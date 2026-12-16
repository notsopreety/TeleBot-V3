const { inlineKeyboard, randomString } = require("../../utils.js");

function stateText(getLang, enabled, list) {
	return getLang("menu", getLang(enabled ? "stateOn" : "stateOff"), list?.length ? list.join(", ") : getLang("empty"));
}

function menuKeyboard(token, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnOn"), callback_data: `ignoreonlyadbox:${token}:on` },
		{ text: getLang("btnOff"), callback_data: `ignoreonlyadbox:${token}:off` }
	]]);
}

function registerCallbacks(event, token, messageID) {
	for (const value of [true, false]) {
		global.TeleBot.onCallback.set(`ignoreonlyadbox:${token}:${value ? "on" : "off"}`, {
			commandName: "ignoreonlyadbox",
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
		name: "ignoreonlyadbox",
		aliases: ["ignoreadboxonly", "ignoreadminboxonly"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "admin",
	},


	onStart: async function ({ args, message, event, threadsData, getLang }) {
		if (!args.length) {
			const chatID = String(event.threadID);
			const [enabled, list] = await Promise.all([
				threadsData.get(chatID, "data.onlyAdminBox", false),
				threadsData.get(chatID, "data.ignoreCommanToOnlyAdminBox", [])
			]);
			const token = randomString(8);
			const sent = await message.reply(stateText(getLang, enabled, list), { reply_markup: menuKeyboard(token, getLang) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id);
			return sent;
		}

		let chatID = String(event.threadID);
		let cursor = 0;
		if (args[0] == "list") {
			if (args[1]) chatID = String(args[1]);
			const list = await threadsData.get(chatID, "data.ignoreCommanToOnlyAdminBox", []);
			return message.reply(list?.length ? getLang("list", chatID, list.join(", ")) : getLang("empty"));
		}
		let remove = false;
		if (args[0] == "remove") {
			remove = true;
			cursor = 1;
		}
		if (args[cursor] && /^-?\d+$/.test(String(args[cursor]))) {
			chatID = String(args[cursor]);
			cursor++;
		}
		const names = args.slice(cursor).map(item => String(item).toLowerCase()).filter(Boolean);
		if (!names.length) return message.SyntaxError();
		const current = new Set((await threadsData.get(chatID, "data.ignoreCommanToOnlyAdminBox", []) || []).map(String));
		for (const name of names) {
			if (remove) current.delete(name);
			else current.add(name);
		}
		await threadsData.set(chatID, [...current], "data.ignoreCommanToOnlyAdminBox");
		return message.reply(getLang(remove ? "removed" : "added", chatID, names.join(", ")));
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		const threadID = Callback.threadID || event.threadID;
		await threadsData.set(threadID, Callback.value, "data.onlyAdminBox");
		const list = await threadsData.get(threadID, "data.ignoreCommanToOnlyAdminBox", []);
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, stateText(getLang, Callback.value, list), {
			reply_markup: menuKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
