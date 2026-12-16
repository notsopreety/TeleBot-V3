const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

function refreshKeyboard(token, getLang) {
	return inlineKeyboard([[{ text: getLang("btnRefresh"), callback_data: `patro:${token}:refresh` }]]);
}

async function fetchPatroText(getLang) {
	try {
		const base = String(global.TeleBot.config?.externalApis?.samirAiApiUrl || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
		const key = global.TeleBot.config?.externalApis?.samirAiApiKey || "";
		const { data: res } = await axios.get(`${base}/patro/detailed`, {
			headers: key ? { Authorization: `Bearer ${key}` } : {},
			timeout: 15000
		});
		const d = res?.data;
		if (!res?.success || !d?.miti)
			throw new Error("Unexpected patro response");

		const bs = [d.miti.gatey, d.miti.mahina, d.miti.barsa].filter(Boolean).join(" ");
		const ad = [d.date?.month, d.date?.day, d.date?.year].filter(Boolean).join(" ");

		const lines = [`📅 ${getLang("title")}`];
		if (bs) lines.push(`${getLang("bsDate")}: ${bs}`);
		if (d.miti.baar) lines.push(`${getLang("weekday")}: ${d.miti.baar}`);
		if (ad) lines.push(`${getLang("adDate")}: ${ad}`);
		if (d.tithi) lines.push(`${getLang("tithi")}: ${d.tithi}`);
		if (d.event) lines.push(`🎉 ${getLang("event")}: ${d.event}`);
		if (d.isHoliday) lines.push(`🏖️ ${getLang("holiday")}`);

		return lines.join("\n");
	}
	catch (error) {
		return error.response?.status === 429 ? getLang("rateLimited") : getLang("failed");
	}
}

module.exports = {
	config: {
		name: "patro",
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "info",
		aliases: ["nepalipatro", "calendar"],
	},

	onStart: async function ({ message, args, event, api, getLang, commandName }) {
		const progress = await message.reply(getLang("loading"));
		const progressId = progress?.message_id ?? progress?.messageID;

		const editProgress = async (text, options) => {
			try {
				if (progressId != null)
					return await api.editMessageText(event.threadID, progressId, text, options);
			}
			catch { }
			return message.reply(text, options);
		};

		// Backend (GET /api/patro/detailed) has no date param: always today.
		if (args.length)
			return editProgress(getLang("todayOnly"));

		const token = randomString(8);
		if (progressId != null) {
			global.TeleBot.onCallback.set(`patro:${token}:refresh`, {
				commandName,
				author: event.senderID,
				token,
				messageID: progressId
			});
		}

		return editProgress(await fetchPatroText(getLang), { reply_markup: refreshKeyboard(token, getLang) });
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		const text = await fetchPatroText(getLang);
		await api.editMessageText(event.threadID, Callback.messageID ?? event.messageID, text, {
			reply_markup: refreshKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
