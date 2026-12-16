const axios = require("axios");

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

// Documented fields first (data.medias[].downloadUrl/type — HD then SD variants
// of the same video — then data.downloadUrl); deep-scan is only a fallback.
function extractMedias(data) {
	const list = [];
	const push = (type, url) => {
		if (!url || !/^https?:\/\//i.test(url)) return;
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
			if (list.length >= 10 || !value || typeof value !== "object" || seen.has(value)) return;
			seen.add(value);
			for (const entry of Object.values(value)) {
				if (typeof entry === "string") {
					const match = entry.match(/https?:\/\/[^\s"'<>]+/i);
					if (match && /\.(mp4|mov|webm|jpg|jpeg|png|webp)(\?|#|$)/i.test(match[0])) {
						push(/\.(mp4|mov|webm)(\?|#|$)/i.test(match[0]) ? "video" : "photo", match[0]);
					}
				}
				else if (entry && typeof entry === "object") walk(entry);
				if (list.length >= 10) return;
			}
		};
		walk(data);
	}

	return list.slice(0, 10);
}

module.exports = {
	config: {
		name: "fbdl",
		aliases: ["facebookdl"],
		version: "1.0",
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
			const { data: payload } = await axios.get(`${base}/download/facebook`, {
				params: { url: targetUrl },
				headers,
				timeout: 90000,
			});
			if (payload?.success === false) throw new Error(payload?.message || "download failed");

			const data = payload?.data || payload;
			const medias = extractMedias(data);
			if (!medias.length) return editProgress(getLang("noMedia"));

			// medias are HD/SD variants of one video (HD first): send only the
			// best, keep every variant for the links fallback.
			const sendMedias = medias.slice(0, 1);
			const caption = String(data?.caption || data?.description || data?.title || "").trim();
			const attachment = sendMedias.map(media => ({ type: media.type, url: media.url }));
			try {
				await message.send(caption ? { body: caption, attachment } : { attachment });
			}
			catch {
				const links = medias.map((media, index) => `${index + 1}. ${media.url}`).join("\n");
				return editProgress(getLang("linksTitle", links));
			}

			if (progress?.message_id) await message.unsend(progress.message_id).catch(() => { });
		}
		catch (error) {
			if (error.response?.status === 429) return editProgress(getLang("rateLimited"));
			const serverMessage = String(error.response?.data?.message || error.message || "").trim();
			return editProgress(serverMessage ? `${getLang("failed")}\n${serverMessage}` : getLang("failed"));
		}
	},
};
