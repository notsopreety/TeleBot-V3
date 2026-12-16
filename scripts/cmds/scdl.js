const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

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
	const mediaRe = /^https?:\/\/\S+\.(mp3|m4a|mp4)(\?|#|$)/i;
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

module.exports = {
	config: {
		name: "scdl",
		aliases: ["soundclouddl"],
		version: "2.1",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "media",
	},

	onStart: async function ({ message, event, args, getLang, api }) {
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
			if (progressID) {
				try { return await message.edit(text, progressID); }
				catch { }
			}
			return opts ? message.reply(text, opts) : message.reply(text);
		};

		try {
			const { data } = await axios.get(`${apiBase()}/download/soundcloud`, {
				params: { url },
				headers: apiHeaders(),
				timeout: 90000
			});
			if (!data?.success || !data?.data) throw new Error(data?.message || data?.error?.message || "empty");

			const track = data.data;
			const title = track.title || track.name || url;
			const mediaUrl = track.downloadUrl || track.download_url || deepScanMediaUrl(track);
			const thumbnail = track.thumbnail || track.thumbnailUrl || "";

			const captionLines = [getLang("caption", title)];
			if (track.artist) captionLines.push(getLang("artist", track.artist));
			if (track.duration) captionLines.push(getLang("duration", String(track.duration)));
			if (track.quality) captionLines.push(getLang("quality", track.quality));
			if (Array.isArray(track.formats) && track.formats.length)
				captionLines.push(getLang("formats", track.formats.filter(Boolean).join(", ")));
			if (track.has320Kbps) captionLines.push(getLang("kbps320"));
			// Add clickable download hyperlink in Markdown format: [Download](url)
			if (mediaUrl) captionLines.push(`[📥 Download](${mediaUrl})`);
			if (track.originalUrl) captionLines.push(`🔗 ${track.originalUrl}`);
			const caption = captionLines.join("\n");

			const rows = [];
			if (mediaUrl) rows.push([{ text: getLang("btnDownload"), url: mediaUrl }]);
			if (track.originalUrl) rows.push([{ text: getLang("btnOpenSource"), url: track.originalUrl }]);
			const keyboard = rows.length ? inlineKeyboard(rows) : undefined;

			if (!mediaUrl) {
				await editProgress(`${getLang("noMedia")}\n\n${caption}`, keyboard ? { reply_markup: keyboard } : undefined);
				return;
			}

			try {
				await message.send({
					body: caption,
					attachment: [{
						type: "audio",
						url: mediaUrl,
						title: track.title || undefined,
						performer: track.artist || undefined,
						duration: track.durationMs ? Math.round(Number(track.durationMs) / 1000) : undefined,
						thumb: thumbnail || undefined
					}],
					...(keyboard ? { reply_markup: keyboard } : {}),
					parse_mode: "Markdown"  // Enable Markdown so [text](url) renders as clickable hyperlink
				});
				if (progressID) await message.unsend(progressID).catch(() => { });
				return;
			}
			catch { }

			// Audio upload rejected: show the artwork card + download buttons.
			if (thumbnail) {
				try {
					await message.send({
						body: caption,
						attachment: [{ type: "photo", url: thumbnail }],
						...(keyboard ? { reply_markup: keyboard } : {}),
						parse_mode: "Markdown"
					});
					if (progressID) await message.unsend(progressID).catch(() => { });
					return;
				}
				catch { }
			}

			await editProgress(`${caption}\n\n${getLang("linkFallback", mediaUrl)}`, keyboard ? { reply_markup: keyboard } : undefined);
		}
		catch (error) {
			if (error?.response?.status === 429) return editProgress(getLang("rateLimited"));
			const detail = error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || "";
			await editProgress(getLang("failed", detail || getLang("unknownError")));
		}
	}
};
