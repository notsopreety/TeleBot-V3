const { inlineKeyboard, randomString } = require("../../utils.js");

const QUICK_PREFIXES = [".", "/", "!", "#"];
const RESET_VALUE = "default";

async function applyReset(threadsData, threadID) {
	await threadsData.deleteKey(threadID, "data.prefix").catch(() => threadsData.set(threadID, null, "data.prefix"));
	const thread = await threadsData.get(threadID);
	if (thread.data?.prefix) await threadsData.set(threadID, "", "data.prefix");
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`prefix:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "prefix",
		aliases: ["showprefix", "setprefix"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "config",
	},


	onStart: async function ({ args, message, event, prefix, threadsData, role, getLang, commandName }) {
		const globalPrefix = global.TeleBot.config.prefix || "/";
		if (!args[0]) {
			const token = randomString(8);
			const sent = await message.reply(`${getLang("current", prefix, globalPrefix)}\n${getLang("pickHint")}`, {
				reply_markup: inlineKeyboard([
					QUICK_PREFIXES.map(value => ({
						text: value,
						callback_data: `prefix:${token}:${value}`
					})),
					[{ text: getLang("btnReset"), callback_data: `prefix:${token}:${RESET_VALUE}` }]
				])
			});
			if (sent?.message_id) {
				for (const value of [...QUICK_PREFIXES, RESET_VALUE])
					global.TeleBot.onCallback.set(`prefix:${token}:${value}`, {
						commandName,
						author: event.senderID,
						token,
						value,
						threadID: String(event.threadID),
						messageID: sent.message_id
					});
			}
			return sent;
		}
		if (role < 1) return message.reply(getLang("noPermission"));
		if (args[0] == "default") {
			await applyReset(threadsData, event.threadID);
			return message.reply(getLang("reset", globalPrefix));
		}
		const next = String(args[0]).trim();
		if (!next) return message.reply(getLang("missing"));
		if (next.length > 10) return message.reply(getLang("missing"));
		await threadsData.set(event.threadID, next, "data.prefix");
		return message.reply(getLang("changed", next));
	},

	onCallback: async function ({ Callback, event, api, threadsData, role, getLang }) {
		if (!Callback.token || ![...QUICK_PREFIXES, RESET_VALUE].includes(Callback.value)) return;
		clearCallbacks(Callback.token);
		if (role < 1) {
			await api.answerCallbackQuery(event.callbackQueryID, getLang("noPermission")).catch(() => { });
			return;
		}
		const globalPrefix = global.TeleBot.config.prefix || "/";
		let text;
		if (Callback.value == RESET_VALUE) {
			await applyReset(threadsData, event.threadID);
			text = getLang("reset", globalPrefix);
		}
		else {
			await threadsData.set(event.threadID, Callback.value, "data.prefix");
			text = getLang("changed", Callback.value);
		}
		await api.editMessageText(
			Callback.threadID || event.threadID,
			Callback.messageID ?? event.messageID,
			text,
			{ reply_markup: { inline_keyboard: [] } }
		).catch(() => { });
	}
};
