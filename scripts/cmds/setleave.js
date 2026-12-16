const { isUrl, inlineKeyboard, randomString } = require("../../utils.js");

const ACTIONS = ["on", "off", "reset"];

async function viewText(threadsData, threadID, getLang) {
	const thread = await threadsData.get(threadID);
	return getLang("view", thread.data?.leaveMessage || "(default)", thread.settings?.sendLeaveMessage !== false ? "on" : "off");
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`setleave:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "setleave",
		aliases: ["setl"],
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
					{ text: getLang("btnOn"), callback_data: `setleave:${token}:on` },
					{ text: getLang("btnOff"), callback_data: `setleave:${token}:off` },
					{ text: getLang("btnReset"), callback_data: `setleave:${token}:reset` }
				]])
			});
			if (sent?.message_id) {
				for (const action of ACTIONS)
					global.TeleBot.onCallback.set(`setleave:${token}:${action}`, {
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
			await threadsData.set(threadID, true, "settings.sendLeaveMessage");
			return message.reply(getLang("turnedOn"));
		}
		if (sub == "off") {
			await threadsData.set(threadID, false, "settings.sendLeaveMessage");
			return message.reply(getLang("turnedOff"));
		}
		if (sub == "reset") {
			await threadsData.set(threadID, "", "data.leaveMessage");
			await threadsData.set(threadID, [], "data.leaveAttachment");
			return message.reply(getLang("reset"));
		}
		if (sub == "file") {
			const url = String(args[1] || "");
			if (!isUrl(url)) return message.SyntaxError();
			await threadsData.set(threadID, [url], "data.leaveAttachment");
			return message.reply(getLang("changedFile"));
		}
		const text = args.join(" ").trim();
		if (!text) return message.SyntaxError();
		await threadsData.set(threadID, text, "data.leaveMessage");
		return message.reply(getLang("changed"));
	},

	onCallback: async function ({ Callback, event, api, threadsData, getLang }) {
		if (!Callback.token || !ACTIONS.includes(Callback.action)) return;
		clearCallbacks(Callback.token);
		const { threadID } = event;
		let done;
		if (Callback.action == "on") {
			await threadsData.set(threadID, true, "settings.sendLeaveMessage");
			done = getLang("turnedOn");
		}
		else if (Callback.action == "off") {
			await threadsData.set(threadID, false, "settings.sendLeaveMessage");
			done = getLang("turnedOff");
		}
		else {
			await threadsData.set(threadID, "", "data.leaveMessage");
			await threadsData.set(threadID, [], "data.leaveAttachment");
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
