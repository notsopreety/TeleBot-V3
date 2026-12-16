const { inlineKeyboard, randomString } = require("../../utils.js");

function stateText(getLang, enabled) {
	return getLang(enabled ? "stateOn" : "stateOff");
}

function menuKeyboard(token, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnOn"), callback_data: `onlyadminbox:${token}:on` },
		{ text: getLang("btnOff"), callback_data: `onlyadminbox:${token}:off` }
	]]);
}

function registerCallbacks(event, token, messageID) {
	for (const value of [true, false]) {
		global.TeleBot.onCallback.set(`onlyadminbox:${token}:${value ? "on" : "off"}`, {
			commandName: "onlyadminbox",
			author: event.senderID,
			token,
			value,
			threadID: String(event.threadID),
			messageID
		});
	}
}

module.exports = {
	config: {
		name: "onlyadminbox",
		aliases: ["onlyadbox", "adboxonly", "adminboxonly"],
		version: "1.3",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ args, message, event, threadsData, getLang }) {
		if (!args.length) {
			const enabled = await threadsData.get(event.threadID, "data.onlyAdminBox", false);
			const token = randomString(8);
			const sent = await message.reply(stateText(getLang, enabled), { reply_markup: menuKeyboard(token, getLang) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id);
			return sent;
		}

		let isSetNoti = false;
		let index = 0;
		let key = "data.onlyAdminBox";
		if (args[0] == "noti") {
			isSetNoti = true;
			index = 1;
			key = "data.hideNotiMessageOnlyAdminBox";
		}
		let value;
		if (args[index] == "on") value = true;
		else if (args[index] == "off") value = false;
		else return message.reply(getLang("syntaxError"));

		await threadsData.set(event.threadID, isSetNoti ? !value : value, key);
		if (isSetNoti)
			return message.reply(value ? getLang("turnedOnNoti") : getLang("turnedOffNoti"));
		return message.reply(value ? getLang("turnedOn") : getLang("turnedOff"));
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		const threadID = Callback.threadID || event.threadID;
		await threadsData.set(threadID, Callback.value, "data.onlyAdminBox");
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, stateText(getLang, Callback.value), {
			reply_markup: menuKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
