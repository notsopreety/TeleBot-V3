const { randomString, inlineKeyboard } = require("../../utils.js");

module.exports = {
	config: {
		name: "rules",
		aliases: ["rule", "grouprules"],
		version: "1.6",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "admin",
	},


	onStart: async function ({ role, args, message, event, threadsData, getLang, commandName, prefix }) {
		const { threadID, senderID } = event;
		let rules = [...(await threadsData.get(threadID, "data.rules", []))];
		const type = args[0];

		async function save() {
			await threadsData.set(threadID, rules, "data.rules");
		}

		if (!type) {
			if (!rules.length) return message.reply(getLang("noRules", prefix));
			const text = rules.map((rule, index) => `${index + 1}. ${rule}`).join("\n");
			const token = randomString(8);
			const options = role >= 1
				? {
					reply_markup: inlineKeyboard([[
						{ text: getLang("btnAddRule"), callback_data: `rules:${token}:add` },
						{ text: getLang("btnClearRules"), callback_data: `rules:${token}:clear` }
					]])
				}
				: {};
			const sent = await message.reply(getLang("yourRules", text), options);
			if (sent?.message_id) {
				global.TeleBot.onReply.set(sent.message_id, {
					commandName,
					author: senderID,
					messageID: sent.message_id
				});
				if (role >= 1) {
					for (const action of ["add", "clear"]) {
						global.TeleBot.onCallback.set(`rules:${token}:${action}`, {
							commandName,
							author: senderID,
							token,
							action,
							threadID: String(threadID),
							messageID: sent.message_id
						});
					}
				}
			}
			return sent;
		}

		if (["add", "-a"].includes(type)) {
			if (role < 1) return message.reply(getLang("noPermissionAdd"));
			const content = args.slice(1).join(" ").trim();
			if (!content) return message.reply(getLang("noContent"));
			rules.push(content);
			await save();
			return message.reply(getLang("success"));
		}

		if (["edit", "-e"].includes(type)) {
			if (role < 1) return message.reply(getLang("noPermissionEdit"));
			const number = Number.parseInt(args[1], 10);
			if (Number.isNaN(number)) return message.reply(getLang("invalidNumber"));
			if (!rules[number - 1])
				return message.reply(`${getLang("rulesNotExist", number)} ${rules.length ? getLang("numberRules", rules.length) : getLang("noRules", prefix)}`);
			const content = args.slice(2).join(" ").trim();
			if (!content) return message.reply(getLang("noContentEdit", number));
			rules[number - 1] = content;
			await save();
			return message.reply(getLang("successEdit", number, content));
		}

		if (["move", "-m"].includes(type)) {
			if (role < 1) return message.reply(getLang("noPermissionMove"));
			const first = Number.parseInt(args[1], 10);
			const second = Number.parseInt(args[2], 10);
			if (Number.isNaN(first) || Number.isNaN(second)) return message.reply(getLang("invalidNumberMove"));
			if (first === second) return message.reply(getLang("sameNumberMove"));
			if (!rules[first - 1] || !rules[second - 1]) return message.reply(getLang("rulesNotExistMove2", first, second));
			[rules[first - 1], rules[second - 1]] = [rules[second - 1], rules[first - 1]];
			await save();
			return message.reply(getLang("successMove", first, second));
		}

		if (["delete", "-d"].includes(type)) {
			if (role < 1) return message.reply(getLang("noPermissionDelete"));
			const number = Number.parseInt(args[1], 10);
			if (Number.isNaN(number)) return message.reply(getLang("invalidNumberDelete"));
			if (!rules[number - 1]) return message.reply(getLang("rulesNotExist", number));
			const [removed] = rules.splice(number - 1, 1);
			await save();
			return message.reply(getLang("successDelete", number, removed));
		}

		if (["remove", "-r"].includes(type)) {
			if (role < 1) return message.reply(getLang("noPermissionRemove"));
			const token = randomString(8);
			const sent = await message.reply(getLang("confirmRemove"), {
				reply_markup: inlineKeyboard([[
					{ text: getLang("btnYesDeleteAll"), callback_data: `rules:${token}:yes` },
					{ text: getLang("btnCancel"), callback_data: `rules:${token}:no` }
				]])
			});
			if (sent?.message_id) {
				for (const choice of ["yes", "no"]) {
					global.TeleBot.onCallback.set(`rules:${token}:${choice}`, {
						commandName,
						author: senderID,
						token,
						choice
					});
				}
				global.TeleBot.onReaction.set(sent.message_id, {
					commandName,
					messageID: sent.message_id,
					author: senderID
				});
			}
			return sent;
		}

		if (["view", "-v"].includes(type)) {
			const number = Number.parseInt(args[1], 10);
			if (Number.isNaN(number)) return message.reply(getLang("invalidNumberView"));
			if (!rules[number - 1]) return message.reply(getLang("rulesNotExist", number));
			return message.reply(`${number}. ${rules[number - 1]}`);
		}

		return message.SyntaxError();
	},

	onReaction: async function ({ Reaction, event, threadsData, message, getLang }) {
		if (String(event.senderID) !== String(Reaction.author)) return;
		await threadsData.set(event.threadID, [], "data.rules");
		Reaction.delete?.();
		return message.reply(getLang("successRemove"));
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang, commandName, prefix }) {
		// Verification: only the user who started the confirmation may tap.
		if (String(event.senderID) !== String(Callback.author)) return;
		if (Callback.action == "add") {
			await api.answerCallbackQuery(event.callbackQueryID, getLang("addHint", prefix), { show_alert: true }).catch(() => { });
			return;
		}
		if (Callback.action == "clear") {
			const token = Callback.token;
			Callback.delete?.();
			global.TeleBot.onCallback.delete(`rules:${token}:add`);
			for (const choice of ["yes", "no"]) {
				global.TeleBot.onCallback.set(`rules:${token}:${choice}`, {
					commandName,
					author: event.senderID,
					token,
					choice,
					threadID: String(event.threadID),
					messageID: event.messageID
				});
			}
			await api.editMessageText(event.threadID, event.messageID, getLang("confirmRemove"), {
				reply_markup: inlineKeyboard([[
					{ text: getLang("btnYesDeleteAll"), callback_data: `rules:${token}:yes` },
					{ text: getLang("btnCancel"), callback_data: `rules:${token}:no` }
				]])
			}).catch(() => { });
			return;
		}
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`rules:${Callback.token}:${choice}`);
		if (Callback.choice !== "yes") {
			await api.editMessageText(event.threadID, event.messageID, `⌛ ${getLang("cancelled")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		await threadsData.set(event.threadID, [], "data.rules");
		await api.editMessageText(event.threadID, event.messageID, `🗑️ ${getLang("successRemove")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	},

	onReply: async function ({ event, Reply, message, threadsData, getLang }) {
		if (String(event.senderID) !== String(Reply.author)) return;
		const rules = await threadsData.get(event.threadID, "data.rules", []);
		const number = Number.parseInt(String(event.body || "").trim(), 10);
		if (Number.isNaN(number)) return message.reply(getLang("invalidNumberView"));
		if (!rules[number - 1]) return message.reply(getLang("rulesNotExist", number));
		return message.reply(`${number}. ${rules[number - 1]}`);
	}
};
