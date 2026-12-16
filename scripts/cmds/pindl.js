const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

const MAX_ITEMS = 10;

function apiUrl() {
	const base = String(global.TeleBot?.config?.externalApis?.samirAiApiUrl || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
	return `${base}/download/pinterest`;
}

function apiHeaders() {
	const key = global.TeleBot?.config?.externalApis?.samirAiApiKey || "";
	return key ? { Authorization: `Bearer ${key}` } : {};
}

function firstUrl(text) {
	const match = String(text || "").match(/https?:\/\/[^\s"'<>]+/);
	return match ? match[0].replace(/[.,;:!?)\]]+$/, "") : "";
}

function isVideoUrl(url) {
	return /\.mp4(?:[?#]|$)/i.test(url);
}

// Fallback only: documented fields are preferred (see mediaEntries).
function collectMediaUrls(node, found = [], seen = new Set()) {
	if (typeof node == "string") {
		if (/^https?:\/\/[^\s"'\\]+\.(?:mp4|jpe?g|png|webp)(?:[?#][^\s"'\\]*)?$/i.test(node) && !seen.has(node)) {
			seen.add(node);
			found.push(node);
		}
	}
	else if (Array.isArray(node)) node.forEach(item => collectMediaUrls(item, found, seen));
	else if (node && typeof node == "object") Object.values(node).forEach(item => collectMediaUrls(item, found, seen));
	return found;
}

function mediaEntries(data) {
	const entries = [];
	const seen = new Set();
	const add = (media) => {
		const url = media?.downloadUrl || media?.url;
		if (!url || seen.has(url) || entries.length >= MAX_ITEMS) return;
		seen.add(url);
		entries.push({
			url,
			type: media.type === "video" || isVideoUrl(url) ? "video" : "photo",
			quality: media.quality || "",
			format: media.format || "",
			dimensions: media.dimensions || "",
			duration: media.duration || "",
			label: media.downloadLabel || "",
			thumbnail: media.thumbnail || ""
		});
	};

	// Documented fields: data.downloadUrl is the primary media,
	// data.medias[] lists the available qualities/slides.
	if (data?.downloadUrl) add(data);
	if (Array.isArray(data?.medias)) data.medias.forEach(add);
	if (entries.length) return entries;

	// Deep-scan fallback when the documented fields are missing/renamed.
	let urls = collectMediaUrls(data);
	if (urls.some(isVideoUrl)) urls = urls.filter(isVideoUrl);
	return urls.slice(0, MAX_ITEMS).map(url => ({
		url,
		type: isVideoUrl(url) ? "video" : "photo",
		quality: "",
		format: "",
		dimensions: "",
		duration: "",
		label: "",
		thumbnail: ""
	}));
}

// Quality variants of one pin share a thumbnail; carousel slides do not.
function isSameMediaSet(entries) {
	if (entries.length < 2) return false;
	if (!entries.some(entry => entry.quality || entry.format || entry.thumbnail)) return false;
	const first = entries[0];
	return entries.every(entry =>
		entry.type === first.type
		&& (entry.thumbnail && first.thumbnail ? entry.thumbnail === first.thumbnail : entry.format === first.format)
	);
}

function optionLabel(entry, getLang) {
	const label = entry.label || entry.quality || entry.format || (entry.type === "video" ? getLang("typeVideo") : getLang("typePhoto"));
	return getLang("downloadBtn", label).slice(0, 48);
}

function buildCaption(data, entry, getLang) {
	const lines = [];
	if (data.title) lines.push(`📌 ${data.title}`);
	const meta = [entry.type === "video" ? getLang("typeVideo") : getLang("typePhoto")];
	const dimensions = entry.dimensions || data.dimensions;
	if (dimensions) meta.push(`📐 ${dimensions}`);
	const duration = entry.duration || data.duration;
	if (duration) meta.push(`⏱ ${duration}`);
	lines.push(meta.join(" • "));
	const quality = entry.quality || data.quality;
	if (quality) lines.push(`⭐ ${getLang("qualityLine", quality)}`);
	const source = data.originalUrl || data.sourceUrl;
	if (source) lines.push(`🔗 ${source}`);
	return lines.join("\n").slice(0, 1000);
}

module.exports = {
	config: {
		name: "pindl",
		aliases: ["pinterestdl"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media"
	},

	onStart: async function ({ message, event, args, getLang, commandName }) {
		const url = firstUrl(args.join(" ")) || firstUrl(event.messageReply?.body);
		if (!url) return message.reply(getLang("missingUrl"));

		const progress = await message.reply(getLang("loading"));

		let data;
		try {
			const response = await axios.get(apiUrl(), { params: { url }, headers: apiHeaders(), timeout: 30000 });
			if (response.data?.success === false || !response.data?.data)
				throw new Error(response.data?.error?.message || response.data?.message || getLang("noMedia"));
			data = response.data.data;
		}
		catch (error) {
			const detail = error.response?.data?.error?.message || error.response?.data?.message || error.message;
			const text = error.response?.status === 429
				? getLang("rateLimited")
				: getLang("failed", detail ? String(detail).slice(0, 300) : getLang("noMedia"));
			return message.edit(text, progress?.message_id).catch(() => { });
		}

		const entries = mediaEntries(data);
		if (!entries.length) return message.edit(getLang("noMedia"), progress?.message_id).catch(() => { });

		const primary = entries[0];
		const variants = entries.length > 1 && isSameMediaSet(entries);
		const outgoing = variants ? [primary] : entries;
		const caption = buildCaption(data, primary, getLang);

		const rows = [];
		if (variants) {
			const token = randomString(8);
			for (let index = 1; index < entries.length; index++) {
				const entry = entries[index];
				global.TeleBot.onCallback.set(`pindl:${token}:${index}`, {
					commandName,
					author: event.senderID,
					token,
					index,
					entries,
					title: data.title || "",
					originalUrl: data.originalUrl || data.sourceUrl || ""
				});
				rows.push([{ text: optionLabel(entry, getLang), callback_data: `pindl:${token}:${index}` }]);
			}
		}
		const source = data.originalUrl || data.sourceUrl;
		if (source) rows.push([{ text: getLang("openSource"), url: source }]);

		let sent = false;
	// source button provided below; caption no longer shows raw URL
		try {
			await message.send({
				body: caption,
				attachment: outgoing.map(entry => ({ type: entry.type, url: entry.url })),
				...(rows.length ? { reply_markup: inlineKeyboard(rows) } : {})
			});
			sent = true;
		}
		catch { }

		if (sent) {
			if (progress?.message_id) await message.unsend(progress.message_id).catch(() => { });
			return;
		}

		// Attachment upload failed (expired/blocked CDN URL): give the links instead.
		const links = entries
			.map((entry, index) => `${entry.label || entry.quality || `#${index + 1}`}: ${entry.url}`)
			.join("\n");
		return message.edit(getLang("linksOnly", links), progress?.message_id).catch(() => { });
	},

	onCallback: async function ({ Callback, event, message, api, getLang }) {
		const entry = Callback.entries?.[Callback.index];
		if (!entry) return;
		const caption = buildCaption({
			title: Callback.title,
			originalUrl: Callback.originalUrl
		}, entry, getLang);
		try {
			await message.send({
				body: caption,
				attachment: [{ type: entry.type, url: entry.url }],
				reply_to_message_id: event.messageID
			});
			Callback.delete?.();
			await api.answerCallbackQuery(event.callbackQueryID, getLang("sentToast")).catch(() => { });
		}
		catch {
			await api.answerCallbackQuery(event.callbackQueryID, getLang("sendFailed"), { show_alert: true }).catch(() => { });
			await message.reply(getLang("linkFallback", entry.url)).catch(() => { });
		}
	}
};
