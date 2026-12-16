const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

const PAGE_SIZE = 10;
const MAX_STORE = 50;
const MAX_CAPTION = 1024;
const SMALL_FILE_MB = 50;

function apiBase() {
	return String(global.TeleBot.config?.externalApis?.samirAiApiUrl || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
}

function apiHeaders() {
	const key = global.TeleBot.config?.externalApis?.samirAiApiKey || "";
	return key ? { Authorization: `Bearer ${key}` } : {};
}

function extractUrl(args, event) {
	const candidates = [(args || []).join(" "), event?.messageReply?.body || ""];
	for (const text of candidates) {
		const match = String(text).match(/https?:\/\/[^\s<>"']+/i);
		if (match) return match[0].replace(/[.,;]+$/, "");
	}
	return null;
}

function deepScanMediaUrl(root) {
	const mediaRe = /^https?:\/\/\S+\.(mp3|m4a|mp4|mkv|webm|mov)(\?|#|$)/i;
	const hits = { preferred: [], any: [] };
	const walk = (value, key = "") => {
		if (typeof value === "string") {
			if (mediaRe.test(value)) {
				if (/download|stream|audio|media|file/i.test(key)) hits.preferred.push(value);
				else hits.any.push(value);
			}
		}
		else if (value && typeof value === "object") {
			for (const [k, v] of Object.entries(value)) walk(v, k);
		}
	};
	walk(root);
	return hits.preferred[0] || hits.any[0] || null;
}

const fileDownloadUrl = (file, share) =>
	file?.downloadUrl || share?.downloadUrl || null;

const fileStreamUrl = (file) =>
	file?.streamUrls?.default || Object.values(file?.streamUrls || {})[0] || null;

const attachmentTypeOf = (file, share) => {
	const map = { video: "video", audio: "audio", image: "photo", document: "document", file: "document", folder: "document" };
	return map[file?.type || share?.type] || "document";
};

function sizeInMB(size) {
	const match = String(size || "").match(/([\d.]+)\s*(KB|MB|GB|TB)/i);
	if (!match) return null;
	const value = Number.parseFloat(match[1]);
	const unit = match[2].toUpperCase();
	if (unit === "KB") return value / 1024;
	if (unit === "GB") return value * 1024;
	if (unit === "TB") return value * 1024 * 1024;
	return value;
}

function isSmall(file, share) {
	const mb = sizeInMB(file?.size || share?.totalSize);
	return mb !== null && mb <= SMALL_FILE_MB;
}

function detailText(share, file, getLang) {
	const title = file?.name || share?.title || share?.originalUrl || "";
	const lines = [getLang("caption", title)];
	if (file?.path) lines.push(getLang("filePath", file.path));
	const type = file?.type || share?.type;
	if (type) lines.push(getLang("typeLine", String(type)));
	const quality = file?.quality;
	if (quality) lines.push(getLang("quality", String(quality).includes("p") || isNaN(Number(quality)) ? String(quality) : `${quality}p`));
	const size = file?.size || share?.totalSize;
	if (size) lines.push(getLang("size", size));
	const duration = file?.duration || share?.duration;
	if (duration) lines.push(getLang("duration", String(duration)));
	if (share?.folders?.length) lines.push(getLang("foldersCount", share.folders.length));
	const total = share?.totalFiles ?? (Array.isArray(share?.files) ? share.files.length : null);
	if (total > 1) lines.push(getLang("totalFilesLine", total));
	if (share?.originalUrl) lines.push(`🔗 ${share.originalUrl}`);
	return lines.join("\n").slice(0, MAX_CAPTION);
}

function linkButtons(share, file, getLang) {
	const rows = [];
	const downloadUrl = fileDownloadUrl(file, share);
	const streamUrl = fileStreamUrl(file);
	const main = [];
	if (downloadUrl) main.push({ text: getLang("btnDownload"), url: downloadUrl });
	if (streamUrl) main.push({ text: getLang("btnStream"), url: streamUrl });
	if (main.length) rows.push(main);
	if (file?.zipUrl) rows.push([{ text: getLang("btnZip"), url: file.zipUrl }]);
	if (share?.originalUrl) rows.push([{ text: getLang("btnOpenShare"), url: share.originalUrl }]);
	return rows;
}

function pageFiles(files, page) {
	return files.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
}

function totalPagesOf(files) {
	return Math.max(1, Math.ceil(files.length / PAGE_SIZE));
}

function pickerRows(files, page, token) {
	return pageFiles(files, page).map((file, offset) => {
		const index = page * PAGE_SIZE + offset;
		return [{
			text: `📄 ${String(file.name || `#${index + 1}`).slice(0, 42)}`,
			callback_data: `terabox:${token}:${index}`
		}];
	});
}

function navRow(page, totalPages, token) {
	if (totalPages <= 1) return [];
	const row = [];
	if (page > 0) row.push({ text: "◀", callback_data: `terabox:${token}:page:${page - 1}` });
	row.push({ text: `${page + 1}/${totalPages}`, callback_data: `terabox:${token}:page:${page}` });
	if (page < totalPages - 1) row.push({ text: "▶", callback_data: `terabox:${token}:page:${page + 1}` });
	return [row];
}

function summaryView(share, files, page, token, getLang) {
	const totalPages = totalPagesOf(files);
	const lines = pageFiles(files, page)
		.map(file => `• ${file.name || "#?"}${file.size ? ` (${file.size})` : ""}`)
		.join("\n");
	const totalFiles = share.totalFiles ?? files.length;
	let text = getLang("filesFound", share.title || share.originalUrl || "", totalFiles, lines);
	if (share.folders?.length) text += `\n${getLang("foldersCount", share.folders.length)}`;
	if (totalFiles > files.length) text += `\n${getLang("showingFiles", files.length, totalFiles)}`;
	text += `\n${getLang("pageLine", page + 1, totalPages)}`;

	const rows = [...pickerRows(files, page, token)];
	const pageSlice = pageFiles(files, page);
	if (pageSlice.length > 1 && pageSlice.every(file => isSmall(file, share) && fileDownloadUrl(file, share)))
		rows.push([{ text: getLang("btnSendAll"), callback_data: `terabox:${token}:sendall:${page}` }]);
	rows.push(...navRow(page, totalPages, token));
	if (share.originalUrl) rows.push([{ text: getLang("btnOpenShare"), url: share.originalUrl }]);
	return { text, keyboard: inlineKeyboard(rows) };
}

function shareSnapshot(share, files) {
	return {
		title: share.title || "",
		originalUrl: share.originalUrl || "",
		type: share.type || "",
		totalFiles: share.totalFiles ?? files.length,
		totalSize: share.totalSize || "",
		duration: share.duration || "",
		thumbnail: share.thumbnail || "",
		downloadUrl: share.downloadUrl || "",
		folders: share.folders || []
	};
}

function registerShareCallbacks(token, commandName, author, messageID, share, files) {
	const base = { commandName, author, token, files, share: shareSnapshot(share, files), messageID };
	files.slice(0, MAX_STORE).forEach((file, index) => {
		global.TeleBot.onCallback.set(`terabox:${token}:${index}`, { ...base, index });
	});
	for (let page = 0; page < totalPagesOf(files); page++) {
		global.TeleBot.onCallback.set(`terabox:${token}:page:${page}`, { ...base, action: "page", page });
		const slice = pageFiles(files, page);
		if (slice.length > 1 && slice.every(file => isSmall(file, share) && fileDownloadUrl(file, share)))
			global.TeleBot.onCallback.set(`terabox:${token}:sendall:${page}`, { ...base, action: "sendall", page });
	}
}

async function sendFileDetail({ message, event, share, files, index, token, getLang, replyTo }) {
	const file = files[index] || files[0];
	if (!file) return undefined;
	const linkRows = linkButtons(share, file, getLang);
	let rows = [...linkRows];
	const downloadUrl = fileDownloadUrl(file, share);
	if (isSmall(file, share) && downloadUrl) {
		rows = [
			[{ text: getLang("btnSendFile"), callback_data: `terabox:${token}:send:${index}` }],
			...linkRows
		];
		global.TeleBot.onCallback.set(`terabox:${token}:send:${index}`, {
			commandName: "teradl",
			author: event.senderID,
			token,
			index,
			action: "send",
			files,
			share
		});
	}
	if (files.length > 1) {
		const page = Math.floor(index / PAGE_SIZE);
		rows.push(...pickerRows(files, page, token));
		rows.push(...navRow(page, totalPagesOf(files), token));
	}
	const keyboard = inlineKeyboard(rows);
	const text = detailText(share, file, getLang);
	const thumbnail = file.thumbnail || share.thumbnail || "";
	const sentOpts = replyTo ? { reply_to_message_id: replyTo } : {};

	if (thumbnail && ["video", "image"].includes(file.type || share.type)) {
		try {
			return await message.send({
				body: text,
				attachment: [{ type: "photo", url: thumbnail }],
				reply_markup: keyboard,
				...sentOpts
			});
		}
		catch { }
	}
	return message.reply(text, { reply_markup: keyboard, ...sentOpts });
}

async function sendPageFiles({ message, event, share, files, page, getLang }) {
	const slice = pageFiles(files, page);
	const eligible = slice.filter(file => fileDownloadUrl(file, share));
	if (!eligible.length) return;
	const attachment = slice.map(file => ({
		type: attachmentTypeOf(file, share),
		url: fileDownloadUrl(file, share),
		title: file.name || ""
	})).filter(item => item.url);
	const caption = [
		getLang("caption", share.title || share.originalUrl || ""),
		getLang("totalFilesLine", share.totalFiles ?? files.length)
	].join("\n");
	try {
		await message.send({
			body: caption,
			attachment,
			reply_to_message_id: event.messageID
		});
		return true;
	}
	catch {
		return false;
	}
}

module.exports = {
	config: {
		name: "teradl",
		aliases: ["teraboxdl"],
		version: "2.1",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media",
	},

	onStart: async function ({ message, event, args, getLang, commandName, api }) {
		const url = extractUrl(args, event);
		if (!url) return message.reply(getLang("missingUrl"));

		const progress = await message.reply(getLang("loading")).catch(() => null);
		const progressID = progress?.message_id ?? progress?.messageID;
		const editProgress = async (text, opts) => {
			if (progressID && api?.editMessageText) {
				try {
					return await api.editMessageText(event.threadID, progressID, text, opts?.reply_markup ? { reply_markup: opts.reply_markup } : {});
				}
				catch { }
			}
			return opts ? message.reply(text, opts) : message.reply(text);
		};

		try {
			const { data } = await axios.get(`${apiBase()}/download/terabox`, {
				params: { url },
				headers: apiHeaders(),
				timeout: 90000
			});
			if (!data?.success || !data?.data) throw new Error(data?.message || data?.error?.message || "empty");

			const share = data.data;
			let files = Array.isArray(share.files) ? share.files : [];
			if (!files.length && share.downloadUrl) {
				files = [{
					name: share.title || url,
					type: share.type || "document",
					size: share.totalSize || "",
					duration: share.duration || "",
					thumbnail: share.thumbnail || "",
					downloadUrl: share.downloadUrl,
					streamUrls: {}
				}];
			}
			const first = files[0] || null;
			const title = share.title || first?.name || url;

			if (!files.length) {
				const fallbackUrl = deepScanMediaUrl(share);
				if (!fallbackUrl) {
					await editProgress(`${getLang("noMedia")}\n\n${getLang("caption", title)}\n🔗 ${share.originalUrl || url}`);
					return;
				}
				files = [{ name: title, type: share.type || "document", downloadUrl: fallbackUrl, streamUrls: {} }];
			}

			const token = randomString(8);
			registerShareCallbacks(token, commandName, event.senderID, progressID, share, files);

			if (files.length > 1) {
				const view = summaryView(share, files, 0, token, getLang);
				await editProgress(view.text, { reply_markup: view.keyboard });
				return;
			}

			const file = files[0];
			const downloadUrl = fileDownloadUrl(file, share);
			const text = detailText(share, file, getLang);
			const thumbnail = file.thumbnail || share.thumbnail || "";

			let sentDetail = false;
			if (isSmall(file, share) && downloadUrl) {
				try {
					await message.send({
						body: text,
						attachment: [{
							type: attachmentTypeOf(file, share),
							url: downloadUrl,
							title: file.name || title
						}],
						reply_markup: inlineKeyboard(linkButtons(share, file, getLang))
					});
					sentDetail = true;
				}
				catch { }
			}

			if (!sentDetail) {
				const keyboard = inlineKeyboard(linkButtons(share, file, getLang));
				if (thumbnail && ["video", "image"].includes(file.type || share.type)) {
					try {
						await message.send({
							body: text,
							attachment: [{ type: "photo", url: thumbnail }],
							reply_markup: keyboard
						});
						sentDetail = true;
					}
					catch { }
				}
				if (!sentDetail) {
					const fallback = downloadUrl
						? `${text}\n\n${getLang("linkFallback", downloadUrl)}`
						: `${getLang("noMedia")}\n\n${text}\n🔗 ${share.originalUrl || url}`;
					await editProgress(fallback, { reply_markup: keyboard });
					sentDetail = true;
				}
			}
			if (progressID) await message.unsend(progressID).catch(() => { });
		}
		catch (error) {
			if (error?.response?.status === 429) return editProgress(getLang("rateLimited"));
			const detail = error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || "";
			await editProgress(getLang("failed", detail || getLang("unknownError")));
		}
	},

	onCallback: async function ({ Callback, event, message, api, getLang }) {
		const files = Callback.files || [];
		const share = Callback.share || {};
		const token = Callback.token || "";

		if (Callback.action === "page") {
			const page = Math.max(0, Math.min(Number(Callback.page || 0), totalPagesOf(files) - 1));
			const view = summaryView(share, files, page, token, getLang);
			await api.editMessageText(event.threadID, Callback.messageID ?? event.messageID, view.text, {
				reply_markup: view.keyboard
			}).catch(() => { });
			return;
		}

		if (Callback.action === "sendall") {
			const ok = await sendPageFiles({
				message,
				event,
				share,
				files,
				page: Number(Callback.page || 0),
				getLang
			});
			if (ok) await api.answerCallbackQuery(event.callbackQueryID, getLang("sentToast")).catch(() => { });
			else await api.answerCallbackQuery(event.callbackQueryID, getLang("sendFailed"), { show_alert: true }).catch(() => { });
			return;
		}

		const index = Number(Callback.index ?? 0);
		const file = files[index];
		if (!file) return;

		if (String(Callback.action || "") === "send") {
			const downloadUrl = fileDownloadUrl(file, share);
			if (!downloadUrl) return;
			try {
				await message.send({
					body: detailText(share, file, getLang),
					attachment: [{
						type: attachmentTypeOf(file, share),
						url: downloadUrl,
						title: file.name || ""
					}],
					reply_to_message_id: event.messageID
				});
				await api.answerCallbackQuery(event.callbackQueryID, getLang("sentToast")).catch(() => { });
			}
			catch {
				await api.answerCallbackQuery(event.callbackQueryID, getLang("sendFailed"), { show_alert: true }).catch(() => { });
				await message.reply(getLang("linkFallback", downloadUrl)).catch(() => { });
			}
			return;
		}

		return sendFileDetail({
			message,
			event,
			share,
			files,
			index,
			token,
			getLang,
			replyTo: event.messageID
		});
	}
};
