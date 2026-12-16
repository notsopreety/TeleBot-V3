const { isUrl, inlineKeyboard, randomString } = require("../../utils.js");

const ACTIONS = ["on", "off", "reset"];

async function viewText(threadsData, threadID, getLang) {
	const thread = await threadsData.get(threadID);
	return getLang("view", thread.data?.welcomeMessage || "(default)", thread.settings?.sendWelcomeMessage !== false ? "on" : "off");
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`setwelcome:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "setwelcome",
		aliases: ["setwc"],
		version: "1.0",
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
			const sent = await message.reply(await viewText(threadsData, threadID, getLang), {
				reply_markup: inlineKeyboard([[
					{ text: getLang("btnOn"), callback_data: `setwelcome:${token}:on` },
					{ text: getLang("btnOff"), callback_data: `setwelcome:${token}:off` },
					{ text: getLang("btnReset"), callback_data: `setwelcome:${token}:reset` }
				]])
			});
			if (sent?.message_id) {
				for (const action of ACTIONS)
					global.TeleBot.onCallback.set(`setwelcome:${token}:${action}`, {
						commandName,
						author: event.senderID,
						token,
						action,
						threadID: String(threadID),
						messageID: sent.message_id
					});
			}
			return sent;
		}
		if (sub == "view") {
			return message.reply(await viewText(threadsData, threadID, getLang));
		}
		if (sub == "on") {
			await threadsData.set(threadID, true, "settings.sendWelcomeMessage");
			return message.reply(getLang("turnedOn"));
		}
		if (sub == "off") {
			await threadsData.set(threadID, false, "settings.sendWelcomeMessage");
			return message.reply(getLang("turnedOff"));
		}
		if (sub == "reset") {
			await threadsData.set(threadID, "", "data.welcomeMessage");
			await threadsData.set(threadID, [], "data.welcomeAttachment");
			return message.reply(getLang("reset"));
		}
		if (sub == "file") {
			const url = String(args[1] || "");
			if (!isUrl(url)) return message.SyntaxError();
			await threadsData.set(threadID, [url], "data.welcomeAttachment");
			return message.reply(getLang("changedFile"));
		}
		const text = args.join(" ").trim();
		if (!text) return message.SyntaxError();
		await threadsData.set(threadID, text, "data.welcomeMessage");
		return message.reply(getLang("changed"));
	},

	onCallback: async function ({ Callback, event, api, threadsData, getLang }) {
		if (!Callback.token || !ACTIONS.includes(Callback.action)) return;
		clearCallbacks(Callback.token);
		const { threadID } = event;
		let done;
		if (Callback.action == "on") {
			await threadsData.set(threadID, true, "settings.sendWelcomeMessage");
			done = getLang("turnedOn");
		}
		else if (Callback.action == "off") {
			await threadsData.set(threadID, false, "settings.sendWelcomeMessage");
			done = getLang("turnedOff");
		}
		else {
			await threadsData.set(threadID, "", "data.welcomeMessage");
			await threadsData.set(threadID, [], "data.welcomeAttachment");
			done = getLang("reset");
		}
		await api.editMessageText(
			Callback.threadID || threadID,
			Callback.messageID ?? event.messageID,
			`${done}\n\n${await viewText(threadsData, threadID, getLang)}`,
			{ reply_markup: { inline_keyboard: [] } }
		).catch(() => { });
	}
};
