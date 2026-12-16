const { isUrl, inlineKeyboard, randomString } = require("../../utils.js");

function viewText(thread, getLang) {
	const rankup = thread.data?.rankup || {};
	return getLang("view", rankup.message || "(default)", (rankup.attachments || []).length);
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`setrankup:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "setrankup",
		aliases: ["setrankupmsg", "setru"],
		version: "1.2",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "config",
	},


	onStart: async function ({ args, message, event, threadsData, getLang, commandName }) {
		const { threadID } = event;
		const sub = String(args[0] || "").toLowerCase();
		if (!sub) {
			const token = randomString(8);
			const thread = await threadsData.get(threadID);
			const sent = await message.reply(viewText(thread, getLang), {
				reply_markup: inlineKeyboard([[
					{ text: getLang("btnReset"), callback_data: `setrankup:${token}:reset` }
				]])
			});
			if (sent?.message_id)
				global.TeleBot.onCallback.set(`setrankup:${token}:reset`, {
					commandName,
					author: event.senderID,
					token,
					threadID: String(threadID),
					messageID: sent.message_id
				});
			return sent;
		}
		if (sub == "text") {
			const text = args.slice(1).join(" ").trim();
			if (!text) return message.SyntaxError();
			await threadsData.set(threadID, text, "data.rankup.message");
			return message.reply(getLang("changedMessage", text));
		}
		if (sub == "file" || sub == "image") {
			const url = String(args[1] || "");
			if (!isUrl(url)) {
				const photo = (event.attachments || []).find(item => item.type == "photo");
				if (!photo) return message.reply(getLang("missingAttachment"));
				return message.reply(getLang("useUrlHint"));
			}
			await threadsData.set(threadID, [url], "data.rankup.attachments");
			return message.reply(getLang("changedFile"));
		}
		if (sub == "reset") {
			await threadsData.set(threadID, {}, "data.rankup");
			return message.reply(getLang("reset"));
		}
		return message.SyntaxError();
	},

	onCallback: async function ({ Callback, event, api, threadsData, getLang }) {
		if (!Callback.token) return;
		clearCallbacks(Callback.token);
		const { threadID } = event;
		await threadsData.set(threadID, {}, "data.rankup");
		const thread = await threadsData.get(threadID);
		await api.editMessageText(
			Callback.threadID || threadID,
			Callback.messageID ?? event.messageID,
			`${getLang("reset")}\n\n${viewText(thread, getLang)}`,
			{ reply_markup: { inline_keyboard: [] } }
		).catch(() => { });
	}
};
