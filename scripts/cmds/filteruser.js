const { randomString, inlineKeyboard } = require("../../utils.js");

function sleep(ms) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

async function runFilter({ minimum, api, threadsData, event, getLang }) {
	const threadData = await threadsData.get(event.threadID);
	const botID = String(global.TeleBot.botID || "");
	const targets = (threadData.members || []).filter(member =>
		Number(member.count || 0) < minimum &&
		member.inGroup !== false &&
		String(member.userID) !== botID &&
		!(threadData.adminIDs || []).map(String).includes(String(member.userID))
	);
	const errors = [];
	const success = [];
	for (const member of targets) {
		try {
			await api.removeUserFromGroup(member.userID, event.threadID);
			success.push(member.userID);
		}
		catch {
			errors.push(member.name || member.userID);
		}
		await sleep(300);
	}
	let text = "";
	if (success.length) text += `${getLang("kickByMsg", success.length, minimum)}\n`;
	if (errors.length) text += `${getLang("kickError", errors.length, errors.join("\n"))}\n`;
	if (!text) text = getLang("noMsg", minimum);
	return text.trim();
}

module.exports = {
	config: {
		name: "filteruser",
		aliases: ["filter", "filterusers"],
		version: "1.6",
		author: "TeleBot-V3",
		countDown: 10,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ api, args, message, event, commandName, getLang }) {
		const threadData = await global.db.threadsData.get(event.threadID);
		if (!(threadData.adminIDs || []).map(String).includes(String(global.TeleBot.botID)))
			return message.reply(getLang("needAdmin"));
		if (isNaN(args[0])) return message.SyntaxError();
		const token = randomString(8);
		const minimum = Number(args[0]);
		const sent = await message.reply(getLang("confirm", args[0]), {
			reply_markup: inlineKeyboard([[
				{ text: getLang("btnYesRemove"), callback_data: `filteruser:${token}:yes` },
				{ text: getLang("btnCancel"), callback_data: `filteruser:${token}:no` }
			]])
		});
		if (sent?.message_id) {
			for (const choice of ["yes", "no"]) {
				global.TeleBot.onCallback.set(`filteruser:${token}:${choice}`, {
					commandName,
					author: event.senderID,
					token,
					choice,
					minimum
				});
			}
			global.TeleBot.onReaction.set(sent.message_id, {
				author: event.senderID,
				messageID: sent.message_id,
				minimum,
				commandName
			});
		}
		void api;
		return sent;
	},

	onReaction: async function ({ api, Reaction, event, threadsData, message, getLang }) {
		if (String(event.senderID) !== String(Reaction.author)) return;
		Reaction.delete?.();
		const text = await runFilter({ minimum: Number(Reaction.minimum || 1), api, threadsData, event, getLang });
		return message.reply(text);
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		if (String(event.senderID) !== String(Callback.author)) return;
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`filteruser:${Callback.token}:${choice}`);
		if (Callback.choice !== "yes") {
			await api.editMessageText(event.threadID, event.messageID, `⌛ ${getLang("cancelled")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		await api.editMessageText(event.threadID, event.messageID, "⏳ Removing inactive members...", { reply_markup: { inline_keyboard: [] } }).catch(() => { });
		const text = await runFilter({ minimum: Number(Callback.minimum || 1), api, threadsData, event, getLang });
		await api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
