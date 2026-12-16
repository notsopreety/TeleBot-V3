const { inlineKeyboard, randomString } = require("../../utils.js");

const DEFAULT_WORDS = ["spamword"];
const MAX_SHOWN = 12;

function normalizeConfig(raw) {
	const config = { ...(raw || {}) };
	if (!Array.isArray(config.words)) config.words = [...DEFAULT_WORDS];
	config.words = [...new Set(config.words.map(word => String(word).trim().toLowerCase()).filter(Boolean))];
	return config;
}

function normalizeInput(words) {
	return [...new Set((words || []).map(word => String(word).trim().toLowerCase()).filter(Boolean))];
}

function viewText(getLang, config) {
	const status = getLang(config.enabled === false ? "stateOff" : "stateOn");
	const action = getLang(config.action === "warn" ? "actionWarn" : "actionDelete");
	const lines = config.words.length
		? config.words.slice(0, MAX_SHOWN).map((word, index) => `${index + 1}. ${word}`).join("\n")
		: getLang("empty");
	let text = getLang("view", status, action, config.words.length, lines);
	if (config.words.length > MAX_SHOWN)
		text += `\n${getLang("moreHint", config.words.length - MAX_SHOWN)}`;
	return text;
}

function menuKeyboard(token, getLang, config, confirmClear = false) {
	if (confirmClear) {
		return inlineKeyboard([
			[{ text: getLang("btnConfirmClear"), callback_data: `badwords:${token}:confirm:clear` }],
			[{ text: getLang("btnCancel"), callback_data: `badwords:${token}:cancel` }]
		]);
	}
	const rows = [[
		{ text: getLang(config.enabled === false ? "btnStatusOff" : "btnStatusOn"), callback_data: `badwords:${token}:toggle:status` },
		{ text: getLang(config.action === "warn" ? "btnActionWarn" : "btnActionDelete"), callback_data: `badwords:${token}:toggle:action` }
	]];
	config.words.slice(0, MAX_SHOWN).forEach((word, index) => {
		rows.push([{ text: `✖ ${word}`.slice(0, 32), callback_data: `badwords:${token}:rm:${index}` }]);
	});
	rows.push([{ text: getLang("btnClear"), callback_data: `badwords:${token}:ask:clear` }]);
	return inlineKeyboard(rows);
}

function registerCallbacks(event, token, messageID, config) {
	const base = {
		commandName: "badwords",
		author: event.senderID,
		token,
		threadID: String(event.threadID),
		messageID
	};
	for (const action of ["toggle:status", "toggle:action", "ask:clear", "confirm:clear", "cancel"])
		global.TeleBot.onCallback.set(`badwords:${token}:${action}`, { ...base, action });
	config.words.slice(0, MAX_SHOWN).forEach((word, index) => {
		global.TeleBot.onCallback.set(`badwords:${token}:rm:${index}`, { ...base, action: "rm", word });
	});
}

async function saveConfig(threadsData, threadID, config) {
	await threadsData.set(threadID, config, "data.badwords");
}

async function editMenu({ Callback, event, api, getLang, config, confirmClear = false }) {
	const threadID = Callback.threadID || event.threadID;
	const text = confirmClear ? getLang("confirmClear") : viewText(getLang, config);
	await api.editMessageText(threadID, Callback.messageID ?? event.messageID, text, {
		reply_markup: menuKeyboard(Callback.token, getLang, config, confirmClear)
	}).catch(() => { });
}

module.exports = {
	config: {
		name: "badwords",
		aliases: ["badword", "badwordlist", "blacklist"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "admin",
		envConfig: {
			action: "delete",
			warn: true
		}
	},


	onStart: async function ({ args, message, event, threadsData, getLang }) {
		const { threadID } = event;
		const config = normalizeConfig(await threadsData.get(threadID, "data.badwords", {}));
		const action = String(args[0] || "");

		if (!action) {
			const token = randomString(8);
			const sent = await message.reply(viewText(getLang, config), { reply_markup: menuKeyboard(token, getLang, config) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id, config);
			return sent;
		}

		if (action == "list") {
			return message.reply(config.words.length ? getLang("list", config.words.join(", ")) : getLang("empty"));
		}
		if (action == "on") {
			config.enabled = true;
			await saveConfig(threadsData, threadID, config);
			return message.reply(getLang("on"));
		}
		if (action == "off") {
			config.enabled = false;
			await saveConfig(threadsData, threadID, config);
			return message.reply(getLang("off"));
		}
		if (action == "action") {
			const next = String(args[1] || "").toLowerCase();
			if (!["delete", "warn"].includes(next)) return message.SyntaxError();
			config.action = next;
			await saveConfig(threadsData, threadID, config);
			return message.reply(getLang("action", next));
		}
		if (action == "add") {
			const words = normalizeInput(args.slice(1));
			if (!words.length) return message.SyntaxError();
			const fresh = words.filter(word => !config.words.includes(word));
			if (!fresh.length) return message.reply(getLang("alreadyAdded", words.join(", ")));
			config.words = [...config.words, ...fresh];
			await saveConfig(threadsData, threadID, config);
			return message.reply(getLang("added", fresh.join(", ")));
		}
		if (action == "remove" || action == "del") {
			const words = normalizeInput(args.slice(1));
			if (!words.length) return message.SyntaxError();
			const removed = words.filter(word => config.words.includes(word));
			if (!removed.length) return message.reply(getLang("notFound", words.join(", ")));
			config.words = config.words.filter(word => !removed.includes(word));
			await saveConfig(threadsData, threadID, config);
			return message.reply(getLang("removed", removed.join(", ")));
		}
		return message.SyntaxError();
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		const threadID = Callback.threadID || event.threadID;
		const config = normalizeConfig(await threadsData.get(threadID, "data.badwords", {}));

		if (Callback.action == "ask:clear") {
			await editMenu({ Callback, event, api, getLang, config, confirmClear: true });
			return;
		}
		if (Callback.action == "confirm:clear") {
			config.words = [];
			await saveConfig(threadsData, threadID, config);
		}
		else if (Callback.action == "toggle:status") {
			config.enabled = config.enabled === false;
			await saveConfig(threadsData, threadID, config);
		}
		else if (Callback.action == "toggle:action") {
			config.action = config.action === "warn" ? "delete" : "warn";
			await saveConfig(threadsData, threadID, config);
		}
		else if (Callback.action == "rm" && Callback.word) {
			config.words = config.words.filter(word => word !== Callback.word);
			await saveConfig(threadsData, threadID, config);
		}
		await editMenu({ Callback, event, api, getLang, config });
	},

	onChat: async function ({ event, message, threadsData, usersData, getLang, envCommands, commandName }) {
		if (event.from?.is_bot) return;
		const config = await threadsData.get(event.threadID, "data.badwords", {});
		if (!config || config.enabled === false) return;
		const words = Array.isArray(config.words) ? config.words : DEFAULT_WORDS;
		if (!words.length) return;
		const body = String(event.body || "").toLowerCase();
		if (!body) return;
		if (!words.some(word => body.includes(String(word).toLowerCase()))) return;

		const action = config.action || envCommands[commandName]?.action || "delete";
		if (action == "delete") {
			try {
				await message.unsend(event.messageID);
			}
			catch { }
		}
		const warn = config.warn ?? envCommands[commandName]?.warn ?? true;
		if (warn) {
			const user = await usersData.get(event.senderID).catch(() => null);
			const name = user?.name || event.userInfo?.name || "User";
			// Send (not reply): the offending message may already be deleted,
			// and Telegram rejects replies to missing messages.
			await message.send({
				body: getLang("detected", name),
				mentions: [{ id: event.senderID, tag: name, name }]
			});
		}
		return undefined;
	}
};
