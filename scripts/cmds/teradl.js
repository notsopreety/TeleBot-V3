const axios = require("axios");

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

const fileMediaUrl = (file) =>
	file?.downloadUrl ||
	file?.streamUrls?.default ||
	Object.values(file?.streamUrls || {})[0] ||
	null;

const attachmentTypeOf = (file, share) => {
	const map = { video: "video", audio: "audio", image: "photo", document: "document", file: "document", folder: "document" };
	return map[file?.type || share?.type] || "document";
};

module.exports = {
	config: {
		name: "teradl",
		aliases: ["teraboxdl"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media",
	},

	onStart: async function ({ message, event, args, getLang }) {
		const url = extractUrl(args, event);
		if (!url) return message.reply(getLang("missingUrl"));

		const progress = await message.reply(getLang("loading")).catch(() => null);
		const progressID = progress?.message_id ?? progress?.messageID;
		const editProgress = async (text) => {
			if (progressID) {
				try { return await message.edit(text, progressID); }
				catch { }
			}
			return message.reply(text);
		};

		try {
			const { data } = await axios.get(`${apiBase()}/download/terabox`, {
				params: { url },
				headers: apiHeaders(),
				timeout: 90000
			});
			if (!data?.success || !data?.data) throw new Error(data?.message || data?.error?.message || "empty");

			const share = data.data;
			const files = Array.isArray(share.files) ? share.files : [];
			const first = files[0] || null;
			const title = share.title || first?.name || url;
			const mediaUrl = share.downloadUrl || fileMediaUrl(first) || deepScanMediaUrl(share);

			if (files.length > 1) {
				const lines = files.slice(0, 15).map((file) => {
					const link = fileMediaUrl(file) || "";
					return `• ${file.name}${file.size ? ` (${file.size})` : ""}${link ? `\n${link}` : ""}`;
				}).join("\n");
				await editProgress(getLang("filesFound", title, share.totalFiles ?? files.length, lines));
				return;
			}

			const captionLines = [getLang("caption", title)];
			if (first?.name && first.name !== title) captionLines.push(getLang("fileName", first.name));
			if (first?.size) captionLines.push(getLang("size", first.size));
			if (first?.duration || share.duration) captionLines.push(getLang("duration", String(first?.duration || share.duration)));
			if (share.folders?.length) captionLines.push(getLang("foldersCount", share.folders.length));
			const caption = captionLines.join("\n");

			if (!mediaUrl) {
				await editProgress(`${getLang("noMedia")}\n\n${caption}\n🔗 ${share.originalUrl || url}`);
				return;
			}

			try {
				await message.send({
					body: caption,
					attachment: [{
						type: attachmentTypeOf(first, share),
						url: mediaUrl,
						title: first?.name || title
					}]
				});
				if (progressID) await message.unsend(progressID).catch(() => { });
			}
			catch {
				await editProgress(`${caption}\n\n${getLang("linkFallback", mediaUrl)}`);
			}
		}
		catch (error) {
			if (error?.response?.status === 429) return editProgress(getLang("rateLimited"));
			const detail = error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || "";
			await editProgress(getLang("failed", detail || getLang("unknownError")));
		}
	}
};
