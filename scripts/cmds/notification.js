const { sleep, randomString, inlineKeyboard } = require("../../utils.js");

async function runBroadcast({ targets, text, delay, api }) {
	let success = 0;
	let failed = 0;
	for (const chatID of targets || []) {
		try {
			await api.sendMessage(text, chatID);
			success++;
		}
		catch {
			failed++;
		}
		await sleep(Number(delay || 250));
	}
	return { success, failed };
}

module.exports = {
	config: {
		name: "notification",
		aliases: ["notify", "noti"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 2,
		category: "owner",
		envConfig: {
			delayPerChat: 250
		}
	},


	onStart: async function ({ args, message, event, threadsData, getLang, envCommands, commandName }) {
		if (args[0] == "confirm") return message.SyntaxError();
		if (!args.length) {
			const token = randomString(8);
			const sent = await message.reply(getLang("menuTitle"), {
				reply_markup: inlineKeyboard([
					[
						{ text: getLang("btnAllChats"), callback_data: `notification:${token}:all` },
						{ text: getLang("btnPrivateChats"), callback_data: `notification:${token}:private` }
					],
					[{ text: getLang("btnHelp"), callback_data: `notification:${token}:help` }]
				])
			});
			if (sent?.message_id) {
				for (const action of ["all", "private", "help"])
					global.TeleBot.onCallback.set(`notification:${token}:${action}`, {
						commandName,
						author: event.senderID,
						token,
						action
					});
			}
			return sent;
		}
		const targetPrivate = args[0] == "private";
		const text = (targetPrivate ? args.slice(1) : args).join(" ").trim();
		if (!text) return message.reply(getLang("missing"));
		const all = await threadsData.getAll();
		const targets = all.filter(thread => targetPrivate ? !thread.isGroup : thread.isGroup).map(thread => String(thread.threadID));
		const delay = Number(envCommands[commandName]?.delayPerChat || 250);
		const token = randomString(8);
		const sent = await message.reply(getLang("confirm", targets.length, text), {
			reply_markup: inlineKeyboard([[
				{ text: getLang("btnSend"), callback_data: `notification:${token}:yes` },
				{ text: getLang("btnCancel"), callback_data: `notification:${token}:no` }
			]])
		});
		if (sent?.message_id) {
			for (const choice of ["yes", "no"]) {
				global.TeleBot.onCallback.set(`notification:${token}:${choice}`, {
					commandName,
					author: event.senderID,
					token,
					choice,
					text,
					targets,
					delay
				});
			}
			global.TeleBot.onReaction.set(sent.message_id, {
				commandName,
				messageID: sent.message_id,
				author: event.senderID,
				text,
				targets,
				delay
			});
		}
		return sent;
	},

	onReaction: async function ({ Reaction, event, api, message, getLang }) {
		if (String(event.senderID) !== String(Reaction.author)) return;
		Reaction.delete?.();
		const { success, failed } = await runBroadcast({ targets: Reaction.targets, text: Reaction.text, delay: Reaction.delay, api });
		return message.reply(getLang("success", success, failed));
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		if (Callback.action) {
			for (const action of ["all", "private", "help"])
				global.TeleBot.onCallback.delete(`notification:${Callback.token}:${action}`);
			const text = Callback.action == "all" ? getLang("menuAllHint")
				: Callback.action == "private" ? getLang("menuPrivateHint")
					: getLang("menuHelp");
			await api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		if (String(event.senderID) !== String(Callback.author)) return;
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`notification:${Callback.token}:${choice}`);
		if (Callback.choice !== "yes") {
			await api.editMessageText(event.threadID, event.messageID, `⌛ ${getLang("cancelled")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		await api.editMessageText(event.threadID, event.messageID, `⏳ ${getLang("sending")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
		const { success, failed } = await runBroadcast({ targets: Callback.targets, text: Callback.text, delay: Callback.delay, api });
		await api.editMessageText(event.threadID, event.messageID, `✅ ${getLang("success", success, failed)}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
