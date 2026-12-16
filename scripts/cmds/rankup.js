const { inlineKeyboard, randomString } = require("../../utils.js");

function menuKeyboard(token, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnOn"), callback_data: `rankup:${token}:on` },
		{ text: getLang("btnOff"), callback_data: `rankup:${token}:off` }
	]]);
}

function registerCallbacks(event, token, messageID) {
	for (const value of [true, false]) {
		global.TeleBot.onCallback.set(`rankup:${token}:${value ? "on" : "off"}`, {
			commandName: "rankup",
			author: event.senderID,
			token,
			value,
			threadID: String(event.threadID),
			messageID
		});
	}
}

function expToLevel(exp, deltaNext) {
	return Math.floor((1 + Math.sqrt(1 + 8 * Number(exp || 0) / deltaNext)) / 2);
}

module.exports = {
	config: {
		name: "rankup",
		aliases: ["rankupmsg", "levelup"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "rank",
		envConfig: {
			deltaNext: 5
		}
	},


	onStart: async function ({ message, event, threadsData, args, getLang }) {
		if (!args || !args.length) {
			const enabled = (await threadsData.get(event.threadID)).settings?.sendRankupMessage === true;
			const token = randomString(8);
			const sent = await message.reply(getLang(enabled ? "stateOn" : "stateOff"), { reply_markup: menuKeyboard(token, getLang) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id);
			return sent;
		}
		if (!["on", "off"].includes(args[0]))
			return message.reply(getLang("syntaxError"));
		const enabled = args[0] == "on";
		await threadsData.set(event.threadID, enabled, "settings.sendRankupMessage");
		return message.reply(enabled ? getLang("turnedOn") : getLang("turnedOff"));
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		const threadID = Callback.threadID || event.threadID;
		await threadsData.set(threadID, Callback.value, "settings.sendRankupMessage");
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, getLang(Callback.value ? "stateOn" : "stateOff"), {
			reply_markup: menuKeyboard(Callback.token, getLang)
		}).catch(() => { });
	},

	onChat: async function ({ threadsData, usersData, event, message, envCommands, commandName, getLang }) {
		try {
			const threadData = await threadsData.get(event.threadID);
			if (!threadData.settings?.sendRankupMessage) return;
			const deltaNext = Number(envCommands[commandName]?.deltaNext || 5);
			const user = await usersData.get(event.senderID);
			const exp = Number(user.exp || 0);
			const currentLevel = expToLevel(exp, deltaNext);
			const previousLevel = expToLevel(exp - 1, deltaNext);
			if (currentLevel <= previousLevel) return;

			let customMessage = threadData.data?.rankup?.message;
			const userName = user.name || event.userInfo?.name || "User";
			let text;
			if (customMessage) {
				text = String(customMessage)
					.replace(/{userNameTag}/g, userName)
					.replace(/{userName}/g, userName)
					.replace(/{oldRank}/g, String(currentLevel - 1))
					.replace(/{currentRank}/g, String(currentLevel));
				await message.reply({
					body: text,
					mentions: customMessage.includes("{userNameTag}") ? [{ id: event.senderID, tag: userName, name: userName }] : undefined
				});
			}
			else {
				text = getLang("notiMessage", currentLevel).replace(/\{userName\}/g, userName);
				await message.reply(text);
			}
		}
		catch { }
	}
};
