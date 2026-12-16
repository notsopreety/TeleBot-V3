const fs = require("fs");
const { inlineKeyboard, randomString } = require("../../utils.js");

function writeConfig() {
	fs.writeFileSync(global.client.dirConfig, JSON.stringify(global.TeleBot.config, null, 2));
}

function adminOnlyConfig() {
	const config = global.TeleBot.config;
	if (!config.adminOnly) config.adminOnly = { enable: false, ignoreCommand: [] };
	if (!Array.isArray(config.adminOnly.ignoreCommand)) config.adminOnly.ignoreCommand = [];
	return config.adminOnly;
}

function stateText(getLang) {
	const adminOnly = adminOnlyConfig();
	const list = adminOnly.ignoreCommand.map(String);
	return getLang("menu", getLang(adminOnly.enable ? "stateOn" : "stateOff"), list.length ? list.join(", ") : getLang("empty"));
}

function menuKeyboard(token, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnOn"), callback_data: `ignoreonlyad:${token}:on` },
		{ text: getLang("btnOff"), callback_data: `ignoreonlyad:${token}:off` }
	]]);
}

function registerCallbacks(event, token, messageID) {
	for (const value of [true, false]) {
		global.TeleBot.onCallback.set(`ignoreonlyad:${token}:${value ? "on" : "off"}`, {
			commandName: "ignoreonlyad",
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
		name: "ignoreonlyad",
		aliases: ["ignoreadonly", "ignoreonlyadmin", "ignoreadminonly"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "admin",
	},


	onStart: async function ({ args, message, event, getLang }) {
		if (!args.length) {
			const token = randomString(8);
			const sent = await message.reply(stateText(getLang), { reply_markup: menuKeyboard(token, getLang) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id);
			return sent;
		}

		const adminOnly = adminOnlyConfig();
		const list = new Set(adminOnly.ignoreCommand.map(String));

		if (args[0] == "list") {
			return message.reply(list.size ? getLang("list", [...list].join(", ")) : getLang("empty"));
		}
		let rest = args;
		let remove = false;
		if (args[0] == "remove" || args[0] == "-d") {
			remove = true;
			rest = args.slice(1);
		}
		const names = rest.map(item => String(item).toLowerCase()).filter(Boolean);
		if (!names.length) return message.SyntaxError();
		for (const name of names) {
			if (remove) list.delete(name);
			else list.add(name);
		}
		adminOnly.ignoreCommand = [...list];
		writeConfig();
		return message.reply(getLang(remove ? "removed" : "added", names.join(", ")));
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		adminOnlyConfig().enable = Callback.value;
		writeConfig();
		await api.editMessageText(Callback.threadID || event.threadID, Callback.messageID ?? event.messageID, stateText(getLang), {
			reply_markup: menuKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
