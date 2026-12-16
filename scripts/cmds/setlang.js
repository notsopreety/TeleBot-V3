const { inlineKeyboard, randomString } = require("../../utils.js");

const SUPPORTED = ["en", "ne", "ko"];
const AUTO = "auto";

async function loadState(usersData, threadsData, senderID, threadID) {
	const user = await usersData.get(senderID);
	const personal = SUPPORTED.includes(user.settings?.lang) ? user.settings.lang : null;
	const thread = await threadsData.get(threadID);
	const groupLang = thread.data?.lang || null;
	let effective = global.TeleBot.config.language || "en";
	if (personal) effective = personal;
	else if (groupLang && groupLang !== AUTO && SUPPORTED.includes(groupLang)) effective = groupLang;
	return { personal, groupLang, effective };
}

function viewText({ personal, groupLang, effective }, getLang) {
	return [
		getLang("viewPersonal", personal || getLang("noneWord")),
		getLang("viewGroup", groupLang || getLang("noneWord")),
		getLang("viewEffective", effective)
	].join("\n");
}

function menuKeyboard(token, role, getLang) {
	const rows = [SUPPORTED.map(code => ({
		text: getLang(`lang_${code}`),
		callback_data: `setlang:${token}:p:${code}`
	}))];
	if (role >= 1) rows.push([
		...SUPPORTED.map(code => ({
			text: getLang(`lang_${code}`),
			callback_data: `setlang:${token}:g:${code}`
		})),
		{ text: getLang("btnAuto"), callback_data: `setlang:${token}:g:${AUTO}` }
	]);
	return inlineKeyboard(rows);
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`setlang:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "setlang",
		aliases: ["lang", "setlanguage"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "config"
	},

	onStart: async function ({ args, message, event, threadsData, usersData, role, getLang, commandName }) {
		const langArg = String(args[0] || "").toLowerCase();
		const groupFlag = args.includes("-g") || args.includes("--group");
		const state = await loadState(usersData, threadsData, event.senderID, event.threadID);

		if (!langArg || langArg === "view" || langArg === "show") {
			const token = randomString(8);
			const sent = await message.reply(
				`${getLang("menuTitle")}\n${viewText(state, getLang)}`,
				{ reply_markup: menuKeyboard(token, role, getLang) }
			);
			if (sent?.message_id) {
				for (const code of SUPPORTED)
					global.TeleBot.onCallback.set(`setlang:${token}:p:${code}`, {
						commandName,
						author: event.senderID,
						token,
						scope: "p",
						value: code,
						threadID: String(event.threadID),
						messageID: sent.message_id
					});
				if (role >= 1)
					for (const value of [...SUPPORTED, AUTO])
						global.TeleBot.onCallback.set(`setlang:${token}:g:${value}`, {
							commandName,
							author: event.senderID,
							token,
							scope: "g",
							value,
							threadID: String(event.threadID),
							messageID: sent.message_id
						});
			}
			return sent;
		}

		if (groupFlag) {
			if (role < 1) return message.reply(getLang("noPermissionGroup"));
			if (langArg === AUTO) {
				await threadsData.set(event.threadID, AUTO, "data.lang");
				return message.reply(getLang("groupAuto"));
			}
			if (!SUPPORTED.includes(langArg)) return message.reply(getLang("unsupported", langArg));
			await threadsData.set(event.threadID, langArg, "data.lang");
			return message.reply(getLang("groupSet", langArg));
		}

		if (langArg === AUTO || langArg === "reset") {
			const user = await usersData.get(event.senderID);
			const settings = { ...(user.settings || {}) };
			delete settings.lang;
			await usersData.set(event.senderID, settings, "settings");
			return message.reply(getLang("personalAuto"));
		}
		if (!SUPPORTED.includes(langArg)) return message.reply(getLang("unsupported", langArg));
		await usersData.set(event.senderID, langArg, "settings.lang");
		return message.reply(getLang("personalSet", langArg));
	},

	onCallback: async function ({ Callback, event, api, usersData, threadsData, role, getLang }) {
		if (!Callback.token || !["p", "g"].includes(Callback.scope)) return;
		clearCallbacks(Callback.token);
		const { scope, value } = Callback;

		if (scope == "g") {
			if (role < 1) {
				await api.answerCallbackQuery(event.callbackQueryID, getLang("noPermissionGroup")).catch(() => { });
				return;
			}
			if (value != AUTO && !SUPPORTED.includes(value)) return;
			await threadsData.set(event.threadID, value, "data.lang");
		}
		else {
			if (!SUPPORTED.includes(value)) return;
			await usersData.set(event.senderID, value, "settings.lang");
		}

		const state = await loadState(usersData, threadsData, event.senderID, event.threadID);
		const done = scope == "g"
			? (value == AUTO ? getLang("groupAuto") : getLang("groupSet", value))
			: getLang("personalSet", value);
		await api.editMessageText(
			Callback.threadID || event.threadID,
			Callback.messageID ?? event.messageID,
			`${done}\n\n${viewText(state, getLang)}`,
			{ reply_markup: { inline_keyboard: [] } }
		).catch(() => { });
	}
};
