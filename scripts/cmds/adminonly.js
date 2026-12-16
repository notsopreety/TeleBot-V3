const fs = require("fs");
const { inlineKeyboard, randomString } = require("../../utils.js");

function writeConfig() {
	fs.writeFileSync(global.client.dirConfig, JSON.stringify(global.TeleBot.config, null, 2));
}

function stateText(getLang, value) {
	return getLang(value ? "stateOn" : "stateOff");
}

function menuText(getLang) {
	const config = global.TeleBot.config;
	const enabled = Boolean(config?.adminOnly?.enable);
	const notiEnabled = !config?.hideNotiMessage?.adminOnly;
	return `${getLang("modeLabel", stateText(getLang, enabled))}\n${getLang("notiLabel", stateText(getLang, notiEnabled))}`;
}

function menuKeyboard(token, getLang) {
	const config = global.TeleBot.config;
	const enabled = Boolean(config?.adminOnly?.enable);
	const notiEnabled = !config?.hideNotiMessage?.adminOnly;
	return inlineKeyboard([
		[{ text: getLang(enabled ? "btnModeOn" : "btnModeOff"), callback_data: `adminonly:${token}:toggle:mode` }],
		[{ text: getLang(notiEnabled ? "btnNotiOn" : "btnNotiOff"), callback_data: `adminonly:${token}:toggle:noti` }]
	]);
}

function registerCallbacks(event, token, messageID, commandName) {
	for (const target of ["mode", "noti"])
		global.TeleBot.onCallback.set(`adminonly:${token}:toggle:${target}`, {
			commandName,
			author: event.senderID,
			token,
			target,
			messageID
		});
}

module.exports = {
	config: {
		name: "adminonly",
		aliases: ["adonly", "onlyad", "onlyadmin"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ args, message, event, getLang, commandName }) {
		const config = global.TeleBot.config;
		if (!args.length) {
			const token = randomString(8);
			const sent = await message.reply(menuText(getLang), { reply_markup: menuKeyboard(token, getLang) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id, commandName);
			return sent;
		}

		let isSetNoti = false;
		let index = 0;
		if (args[0] == "noti") {
			isSetNoti = true;
			index = 1;
		}
		let value;
		if (args[index] == "on") value = true;
		else if (args[index] == "off") value = false;
		else return message.SyntaxError();

		if (!config.adminOnly) config.adminOnly = { enable: false, ignoreCommand: [] };
		if (!config.hideNotiMessage) config.hideNotiMessage = {};
		if (isSetNoti) config.hideNotiMessage.adminOnly = !value;
		else config.adminOnly.enable = value;
		writeConfig();

		if (isSetNoti)
			return message.reply(value ? getLang("turnedOnNoti") : getLang("turnedOffNoti"));
		return message.reply(value ? getLang("turnedOn") : getLang("turnedOff"));
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		if (!Callback.token || !["mode", "noti"].includes(Callback.target)) return;
		const config = global.TeleBot.config;
		if (!config.adminOnly) config.adminOnly = { enable: false, ignoreCommand: [] };
		if (!config.hideNotiMessage) config.hideNotiMessage = {};
		if (Callback.target == "mode") config.adminOnly.enable = !config.adminOnly.enable;
		else config.hideNotiMessage.adminOnly = !config.hideNotiMessage.adminOnly;
		writeConfig();

		await api.editMessageText(event.threadID, Callback.messageID ?? event.messageID, menuText(getLang), {
			reply_markup: menuKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
