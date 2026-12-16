const { convertTime, inlineKeyboard, randomString } = require("../../utils.js");

async function restartBot({ message, event, getLang, globalData, api, editMessageID }) {
	const sent = editMessageID
		? await api.editMessageText(event.threadID, editMessageID, getLang("restartting"), { reply_markup: { inline_keyboard: [] } }).catch(() => null)
		: await message.reply(getLang("restartting"));
	try {
		await globalData.get("restartInfo", "data", {});
		await globalData.set("restartInfo", {
			chatID: String(event.threadID),
			messageID: editMessageID || sent?.message_id,
			by: String(event.senderID),
			at: Date.now()
		}, "data");
	}
	catch { }
	try {
		await global.db.database?.flush?.();
	}
	catch { }
	process.exit(2);
}

module.exports = {
	config: {
		name: "restart",
		aliases: ["reboot", "botrestart"],
		version: "1.1",
		author: "TeleBot-V3",
		countDown: 5,
		role: 2,
		category: "owner",
	},


	onLoad: async function ({ api, globalData }) {
		try {
			const info = await globalData.get("restartInfo", "data", null);
			if (!info?.chatID || !info?.messageID) return;
			const seconds = Math.max(0, Math.floor((Date.now() - Number(info.at || Date.now())) / 1000));
			const text = `✅ Bot restarted\n⏰ Time: ${convertTime(seconds * 1000)}`;
			try {
				await api.editMessageText(info.chatID, info.messageID, text, { reply_markup: { inline_keyboard: [] } });
			}
			catch {
				await api.sendMessage(text, info.chatID).catch(() => { });
			}
			await globalData.remove("restartInfo").catch(() => { });
		}
		catch { }
	},

	onStart: async function ({ message, event, args, getLang, globalData, commandName, api }) {
		const lowerArgs = (args || []).map(arg => String(arg).toLowerCase());
		if (lowerArgs.some(arg => ["-f", "--force"].includes(arg)) || ["now", "yes", "confirm"].includes(lowerArgs[0] || ""))
			return restartBot({ message, event, getLang, globalData, api });

		const token = randomString(8);
		const sent = await message.reply(getLang("confirmRestart"), {
			reply_markup: inlineKeyboard([[
				{ text: getLang("btnYesRestart"), callback_data: `restart:${token}:yes` },
				{ text: getLang("btnCancel"), callback_data: `restart:${token}:no` }
			]])
		});
		if (sent?.message_id) {
			for (const choice of ["yes", "no"])
				global.TeleBot.onCallback.set(`restart:${token}:${choice}`, {
					commandName,
					author: event.senderID,
					token,
					choice
				});
		}
		return sent;
	},

	onCallback: async function ({ Callback, message, event, api, getLang, globalData }) {
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`restart:${Callback.token}:${choice}`);
		if (Callback.choice !== "yes")
			return api.editMessageText(event.threadID, event.messageID, getLang("cancelled"), { reply_markup: { inline_keyboard: [] } }).catch(() => { });
		return restartBot({ message, event, getLang, globalData, api, editMessageID: event.messageID });
	}
};
