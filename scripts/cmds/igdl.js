const axios = require("axios");
const { inlineKeyboard } = require("../../utils.js");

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

// Documented fields first (data.medias[].downloadUrl/type, then data.downloadUrl);
// deep-scan is only a fallback if the shape changes.
function extractMedias(data) {
	const list = [];
	const push = (type, url) => {
		if (!url || !/^https?:\/\//i.test(url) || list.length >= MAX_MEDIAS) return;
		if (!list.some(media => media.url === url)) list.push({ type, url });
	};

	if (Array.isArray(data?.medias)) {
		for (const item of data.medias) {
			const url = item?.downloadUrl || item?.url || item?.videoUrl || item?.imageUrl || item?.src;
			if (url) push(mediaTypeOf(item, data.type, url), url);
		}
	}
	if (!list.length && data?.downloadUrl) push(mediaTypeOf(data, data.type, data.downloadUrl), data.downloadUrl);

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

function buildCaption(data) {
	const text = String(data?.caption || data?.title || "").trim();
	const author = data?.author || {};
	const name = String(author.name || "").trim();
	const username = String(author.username || "").trim();
	const credit = name || username
		? `👤 ${[name, username ? `(@${username})` : ""].filter(Boolean).join(" ")}`
		: "";
	const footer = [credit, data?.originalUrl ? `🔗 ${data.originalUrl}` : ""].filter(Boolean).join("\n");
	return footer ? (text ? `${text}\n\n${footer}` : footer) : text;
}

module.exports = {
	config: {
		name: "igdl",
		aliases: ["instagramdl"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media",
	},

	onStart: async function ({ message, event, args, getLang }) {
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
			const { data: payload } = await axios.get(`${base}/download/instagram`, {
				params: { url: targetUrl },
				headers,
				timeout: 90000,
			});
			if (payload?.success === false) throw new Error(payload?.message || payload?.error?.message || "download failed");

			const data = payload?.data || payload;
			const medias = extractMedias(data);
			if (!medias.length) return editProgress(getLang("noMedia"));

			const caption = buildCaption(data);
			const captionFits = caption.length <= MAX_CAPTION;
			const keyboard = data?.originalUrl
				? inlineKeyboard([[{ text: getLang("openSource"), url: data.originalUrl }]])
				: undefined;
			const attachment = medias.map(media => ({ type: media.type, url: media.url }));

			// Batch first (mixed photo/video albums are supported), then send the
			// full caption as text when it exceeds Telegram's caption limit.
			let batchSent = false;
			try {
				await message.send({
					...(caption && captionFits ? { body: caption } : {}),
					attachment,
					...(keyboard ? { reply_markup: keyboard } : {})
				});
				batchSent = true;
			}
			catch { }

			let failed = [];
			if (!batchSent) {
				// One bad URL shouldn't kill the whole batch: retry individually.
				for (let index = 0; index < medias.length; index++) {
					const media = medias[index];
					try {
						await message.send({
							...(index == 0 && caption && captionFits ? { body: caption } : {}),
							attachment: [{ type: media.type, url: media.url }],
							...(index == 0 && keyboard ? { reply_markup: keyboard } : {})
						});
						batchSent = true;
					}
					catch {
						failed.push(media.url);
					}
				}
			}

			if (!batchSent) {
				const links = medias.map((media, index) => `${index + 1}. ${media.url}`).join("\n");
				return editProgress(getLang("linksTitle", links));
			}

			if (caption && !captionFits) {
				await message.send({ body: caption, parse_mode: false }).catch(() => { });
			}
			if (failed.length) {
				const links = failed.map((url, index) => `${index + 1}. ${url}`).join("\n");
				await message.reply(getLang("linksTitle", links)).catch(() => { });
			}

			if (progress?.message_id) await message.unsend(progress.message_id).catch(() => { });
		}
		catch (error) {
			if (error.response?.status === 429) return editProgress(getLang("rateLimited"));
			const serverMessage = String(error.response?.data?.error?.message || error.response?.data?.message || error.message || "").trim();
			return editProgress(serverMessage ? `${getLang("failed")}\n${serverMessage}` : getLang("failed"));
		}
	},
};
