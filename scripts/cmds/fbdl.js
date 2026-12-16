const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

const MAX_MEDIAS = 10;
const MAX_CAPTION = 1024;

function backend() {
	const base = String(global.TeleBot.config?.externalApis?.samirAiApiUrl || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
	const key = global.TeleBot.config?.externalApis?.samirAiApiKey || "";
	return { base, headers: key ? { Authorization: `Bearer ${key}` } : {} };
}

function extractTargetUrl({ args, event }) {
	const fromArgs = (args || []).join(" ");
	const match = fromArgs.match(/https?:\/\/[^\s<>"')]+/i)
		|| String(event?.messageReply?.body || "").match(/https?:\/\/[^\s<>"')]+/i);
	return match ? match[0].replace(/[.,;:]+$/, "") : null;
}

function mediaTypeOf(item, fallbackType, url) {
	const type = String(item?.type || fallbackType || "").toLowerCase();
	if (type === "video" || type === "reel") return "video";
	if (type === "image" || type === "photo") return "photo";
	return /\.(mp4|mov|webm)(\?|#|$)/i.test(url || "") ? "video" : "photo";
}

// Documented fields first (data.medias[].downloadUrl/type/quality, then
// data.downloadUrl); deep-scan is only a fallback if the shape changes.
function extractMedias(data) {
	const list = [];
	const push = (type, url, quality = "", thumbnail = "") => {
		if (!url || !/^https?:\/\//i.test(url) || list.length >= MAX_MEDIAS) return;
		if (!list.some(media => media.url === url)) list.push({ type, url, quality: String(quality || ""), thumbnail: String(thumbnail || "") });
	};

	if (Array.isArray(data?.medias)) {
		for (const item of data.medias) {
			const url = item?.downloadUrl || item?.url || item?.videoUrl || item?.imageUrl || item?.src;
			if (url) push(mediaTypeOf(item, data.type, url), url, item?.quality, item?.thumbnail);
		}
	}
	if (!list.length && data?.downloadUrl) push(mediaTypeOf(data, data.type, data.downloadUrl), data.downloadUrl, data?.quality, data?.thumbnail);

	if (!list.length && data) {
		const seen = new Set();
		const walk = (value) => {
			if (list.length >= MAX_MEDIAS || !value || typeof value !== "object" || seen.has(value)) return;
			seen.add(value);
			for (const entry of Object.values(value)) {
				if (typeof entry === "string") {
					const match = entry.match(/https?:\/\/[^\s"'<>]+/i);
					if (match && /\.(mp4|mov|webm|jpg|jpeg|png|webp)(\?|#|$)/i.test(match[0])) {
						push(/\.(mp4|mov|webm)(\?|#|$)/i.test(match[0]) ? "video" : "photo", match[0]);
					}
				}
				else if (entry && typeof entry === "object") walk(entry);
				if (list.length >= MAX_MEDIAS) return;
			}
		};
		walk(data);
	}

	return list.slice(0, MAX_MEDIAS);
}

// HD/SD variants of one video share a thumbnail; carousel slides do not.
function isQualitySet(entries) {
	if (entries.length < 2) return false;
	const first = entries[0];
	return entries.every(entry =>
		entry.type === first.type
		&& (!entry.thumbnail || !first.thumbnail || entry.thumbnail === first.thumbnail)
	);
}

function buildCaption(data, primary, getLang) {
	const lines = [];
	const text = String(data.caption || data.description || "").trim();
	const title = String(data.title || "").trim();
	if (title && !text.includes(title)) lines.push(`📌 ${title}`);
	if (text) lines.push(text);
	const meta = [primary.type === "video" ? getLang("typeVideo") : getLang("typePhoto")];
	if (data.duration) meta.push(`⏱ ${data.duration}`);
	if (primary.quality) meta.push(`⭐ ${getLang("qualityLine", primary.quality)}`);
	lines.push(meta.join(" • "));
	if (data.originalUrl) lines.push(`🔗 ${data.originalUrl}`);
	return lines.join("\n");
}

function optionLabel(entry, getLang) {
	return getLang("downloadBtn", entry.quality || (entry.type === "video" ? getLang("typeVideo") : getLang("typePhoto"))).slice(0, 48);
}

module.exports = {
	config: {
		name: "fbdl",
		aliases: ["facebookdl"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media",
	},

	onStart: async function ({ message, event, args, getLang, commandName }) {
		const targetUrl = extractTargetUrl({ args, event });
		if (!targetUrl) return message.reply(getLang("missingUrl"));

		const progress = await message.reply(getLang("loading")).catch(() => null);
		const editProgress = async (text) => {
			try {
				if (progress?.message_id) await message.edit(text, progress.message_id);
				else await message.reply(text);
			}
			catch { }
		};

		try {
			const { base, headers } = backend();
			const { data: payload } = await axios.get(`${base}/download/facebook`, {
				params: { url: targetUrl },
				headers,
				timeout: 90000,
			});
			if (payload?.success === false) throw new Error(payload?.message || payload?.error?.message || "download failed");

			const data = payload?.data || payload;
			const medias = extractMedias(data);
			if (!medias.length) return editProgress(getLang("noMedia"));

			const variants = medias.length > 1 && isQualitySet(medias);
			const primary = medias[0];
			const outgoing = variants ? [primary] : medias;
			const caption = buildCaption(data, primary, getLang);
			const captionFits = caption.length <= MAX_CAPTION;

			const rows = [];
			if (variants) {
				const token = randomString(8);
				for (let index = 1; index < medias.length; index++) {
					const entry = medias[index];
					global.TeleBot.onCallback.set(`fbdl:${token}:${index}`, {
						commandName,
						author: event.senderID,
						token,
						index,
						medias,
						data: {
							title: data.title || "",
							caption: data.caption || "",
							description: data.description || "",
							duration: data.duration || "",
							originalUrl: data.originalUrl || ""
						}
					});
					rows.push([{ text: optionLabel(entry, getLang), callback_data: `fbdl:${token}:${index}` }]);
				}
			}
			if (data.originalUrl) rows.push([{ text: getLang("openSource"), url: data.originalUrl }]);

			const attachment = outgoing.map(media => ({ type: media.type, url: media.url }));
			let sent = false;
			try {
				await message.send({
					...(caption && captionFits ? { body: caption } : {}),
					attachment,
					...(rows.length ? { reply_markup: inlineKeyboard(rows) } : {})
				});
				sent = true;
			}
			catch { }

			if (!sent && !variants && medias.length > 1) {
				// Album rejected (one bad URL): retry one by one.
				for (const media of medias) {
					try {
						await message.send({
							...(caption && captionFits ? { body: caption } : {}),
							attachment: [{ type: media.type, url: media.url }]
						});
						sent = true;
					}
					catch { }
				}
			}

			if (!sent) {
				const links = medias
					.map((media, index) => `${media.quality || `#${index + 1}`}: ${media.url}`)
					.join("\n");
				return editProgress(getLang("linksTitle", links));
			}

			if (caption && !captionFits)
				await message.send({ body: caption, parse_mode: false }).catch(() => { });

			if (progress?.message_id) await message.unsend(progress.message_id).catch(() => { });
		}
		catch (error) {
			if (error.response?.status === 429) return editProgress(getLang("rateLimited"));
			const serverMessage = String(error.response?.data?.error?.message || error.response?.data?.message || error.message || "").trim();
			return editProgress(serverMessage ? `${getLang("failed")}\n${serverMessage}` : getLang("failed"));
		}
	},

	onCallback: async function ({ Callback, event, message, api, getLang }) {
		const entry = Callback.medias?.[Callback.index];
		if (!entry) return;
		const caption = buildCaption(Callback.data || {}, entry, getLang);
		const captionFits = caption.length <= MAX_CAPTION;
		try {
			await message.send({
				...(caption && captionFits ? { body: caption } : {}),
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
		if (caption && !captionFits)
			await message.send({ body: caption, parse_mode: false }).catch(() => { });
	}
};
