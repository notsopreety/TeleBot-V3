const axios = require("axios");

const MAX_ITEMS = 10;

function apiUrl() {
	const base = String(global.TeleBot?.config?.externalApis?.samirAiApiUrl || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
	return `${base}/download/tiktok`;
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

// Fallback only: documented fields are preferred (see attachmentsFrom).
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

function attachmentsFrom(data) {
	const items = [];
	const seen = new Set();
	const push = (url, type) => {
		if (!url || seen.has(url) || items.length >= MAX_ITEMS) return;
		seen.add(url);
		items.push({ type: type == "video" ? "video" : "photo", url });
	};

	// Documented fields: data.downloadUrl is the no-watermark video URL
	// (video posts) or the first slide (photo posts); data.medias[] covers
	// slide sets. Prefer the no-watermark URL, then the rest of the slides.
	if (data?.downloadUrl) push(data.downloadUrl, data.type == "photo" ? "photo" : isVideoUrl(data.downloadUrl) ? "video" : data.type);
	if (Array.isArray(data?.medias)) {
		for (const media of data.medias) push(media?.downloadUrl, media?.type == "image" ? "photo" : media?.type);
	}
	if (items.length) return items;

	// Deep-scan fallback when the documented fields are missing/renamed.
	let urls = collectMediaUrls(data);
	const videos = urls.filter(isVideoUrl);
	if (videos.length) urls = videos; // a TikTok video post has one real .mp4; jpgs are covers/avatars
	return urls.slice(0, MAX_ITEMS).map(url => ({ type: isVideoUrl(url) ? "video" : "photo", url }));
}

module.exports = {
	config: {
		name: "tikdl",
		aliases: ["tiktokdl"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media"
	},

	onStart: async function ({ message, event, args, getLang }) {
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

		const attachments = attachmentsFrom(data);
		if (!attachments.length) return message.edit(getLang("noMedia"), progress?.message_id).catch(() => { });

		const caption = String(data.caption || data.title || "");
		const body = caption.length > 1024 ? caption.slice(0, 1021) + "..." : caption;

		let sent = false;
		try {
			await message.send({ body: body || undefined, attachment: attachments });
			sent = true;
		}
		catch { }

		if (sent) {
			if (progress?.message_id) await message.unsend(progress.message_id).catch(() => { });
			return;
		}

		// Attachment upload failed (expired/blocked CDN URL): give the links instead.
		return message.edit(getLang("linksOnly", attachments.map(item => item.url).join("\n")), progress?.message_id).catch(() => { });
	}
};
