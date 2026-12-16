const { randomString, inlineKeyboard } = require("../../utils.js");

function confirmButtons(token, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnYes"), callback_data: `shortcut:${token}:yes` },
		{ text: getLang("btnCancel"), callback_data: `shortcut:${token}:no` }
	]]);
}

function registerShortcutConfirm(entry) {
	for (const choice of ["yes", "no"]) {
		global.TeleBot.onCallback.set(`shortcut:${entry.token}:${choice}`, { ...entry, choice });
	}
}

function formatList(shortcuts, getLang) {
	return getLang("list", shortcuts.map(item => `- ${item.key} => ${item.content}`).join("\n"));
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`shortcut:${token}:`)) global.TeleBot.onCallback.delete(key);
}

async function applyShortcutConfirm({ entry, threadsData, event, getLang }) {
	const { threadID } = event;
	const shortcuts = [...(await threadsData.get(threadID, "data.shortcut", []))];
	if (entry.type == "removeAll") {
		await threadsData.set(threadID, [], "data.shortcut");
		return getLang("removedAll");
	}
	if (entry.type == "replaceContent") {
		const index = shortcuts.findIndex(item => item.key === entry.key);
		const next = { key: entry.key, content: entry.content, attachments: entry.attachments || [], author: String(event.senderID), createdAt: new Date().toISOString() };
		if (index == -1) shortcuts.push(next);
		else shortcuts[index] = next;
		await threadsData.set(threadID, shortcuts, "data.shortcut");
		let text = getLang("added", entry.key, entry.content);
		if (next.attachments.length) text += getLang("addedAttachment", next.attachments.length);
		return text;
	}
	return "";
}

module.exports = {
	config: {
		name: "shortcut",
		aliases: ["short"],
		version: "1.14",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "config",
	},


	onStart: async function ({ args, threadsData, message, event, role, getLang, commandName, removeCommandNameFromBody }) {
		const { threadID, senderID } = event;
		const shortcuts = [...(await threadsData.get(threadID, "data.shortcut", []))];
		const sub = String(args[0] || "").toLowerCase();

		function attachmentsFromCurrent() {
			return [...(event.attachments || []), ...(event.messageReply?.attachments || [])]
				.filter(item => item.file_id)
				.map(item => ({ type: item.type, file_id: item.file_id }));
		}

		if (!sub) {
			if (!shortcuts.length) return message.reply(getLang("empty"));
			const token = randomString(8);
			const sent = await message.reply(formatList(shortcuts, getLang), {
				reply_markup: inlineKeyboard(shortcuts.map((item, index) => [{
					text: getLang("btnDelete", item.key),
					callback_data: `shortcut:${token}:del:${index}`
				}]))
			});
			if (sent?.message_id) {
				shortcuts.forEach((item, index) => {
					global.TeleBot.onCallback.set(`shortcut:${token}:del:${index}`, {
						commandName,
						author: senderID,
						token,
						action: "delete",
						key: item.key,
						threadID: String(threadID),
						messageID: sent.message_id
					});
				});
			}
			return sent;
		}

		if (sub == "add") {
			const body = removeCommandNameFromBody();
			const afterAdd = body.slice(body.toLowerCase().indexOf("add") + 3).trim();
			const splitAt = afterAdd.indexOf("=>");
			const key = (splitAt == -1 ? afterAdd : afterAdd.slice(0, splitAt)).trim().toLowerCase();
			const content = (splitAt == -1 ? "" : afterAdd.slice(splitAt + 2)).trim();
			const attachments = attachmentsFromCurrent();
			if (!key || (!content && !attachments.length))
				return message.reply(getLang("missingContent"));
			const existing = shortcuts.find(item => item.key === key);
			if (existing) {
				if (String(existing.author) === String(senderID)) {
					const token = randomString(8);
					const sent = await message.reply(getLang("shortcutExists", key), { reply_markup: confirmButtons(token, getLang) });
					if (sent?.message_id) {
						registerShortcutConfirm({
							commandName,
							token,
							author: senderID,
							type: "replaceContent",
							key,
							content,
							attachments
						});
						global.TeleBot.onReaction.set(sent.message_id, {
							commandName,
							messageID: sent.message_id,
							author: senderID,
							type: "replaceContent",
							key,
							content,
							attachments
						});
					}
					return sent;
				}
				return message.reply(getLang("shortcutExistsByOther", key));
			}
			shortcuts.push({ key, content, attachments, author: String(senderID), createdAt: new Date().toISOString() });
			await threadsData.set(threadID, shortcuts, "data.shortcut");
			let text = getLang("added", key, content);
			if (attachments.length) text += getLang("addedAttachment", attachments.length);
			return message.reply(text);
		}

		if (sub == "del" || sub == "delete") {
			const key = String(args[1] || "").toLowerCase();
			if (!key) return message.reply(getLang("missingKey"));
			const index = shortcuts.findIndex(item => item.key === key);
			if (index == -1) return message.reply(getLang("notFound", key));
			if (String(shortcuts[index].author) !== String(senderID) && role < 1)
				return message.reply(getLang("onlyAdmin"));
			shortcuts.splice(index, 1);
			await threadsData.set(threadID, shortcuts, "data.shortcut");
			return message.reply(getLang("deleted", key));
		}

		if (sub == "remove" || sub == "reset") {
			if (role < 1) return message.reply(getLang("onlyAdminRemoveAll"));
			const token = randomString(8);
			const sent = await message.reply(getLang("confirmRemoveAll"), { reply_markup: confirmButtons(token, getLang) });
			if (sent?.message_id) {
				registerShortcutConfirm({ commandName, token, author: senderID, type: "removeAll" });
				global.TeleBot.onReaction.set(sent.message_id, {
					commandName,
					messageID: sent.message_id,
					author: senderID,
					type: "removeAll"
				});
			}
			return sent;
		}

		if (sub == "list") {
			let filtered = shortcuts;
			const filterType = String(args[1] || "").toLowerCase();
			const keyword = String(args[2] || "").toLowerCase();
			if (keyword) {
				if (filterType == "start") filtered = shortcuts.filter(item => item.key.startsWith(keyword));
				else if (filterType == "end") filtered = shortcuts.filter(item => item.key.endsWith(keyword));
				else filtered = shortcuts.filter(item => item.key.includes(keyword));
			}
			if (!filtered.length) return message.reply(getLang("empty"));
			return message.reply(formatList(filtered, getLang));
		}

		return message.SyntaxError();
	},

	onReaction: async function ({ Reaction, event, threadsData, message, getLang }) {
		if (String(event.senderID) !== String(Reaction.author)) return;
		Reaction.delete?.();
		const text = await applyShortcutConfirm({ entry: Reaction, threadsData, event, getLang });
		return text ? message.reply(text) : undefined;
	},

	onCallback: async function ({ Callback, event, threadsData, api, role, getLang }) {
		if (String(event.senderID) !== String(Callback.author)) return;
		if (Callback.action == "delete") {
			clearCallbacks(Callback.token);
			const shortcuts = [...(await threadsData.get(event.threadID, "data.shortcut", []))];
			const index = shortcuts.findIndex(item => item.key === Callback.key);
			if (index == -1) {
				await api.answerCallbackQuery(event.callbackQueryID, getLang("notFound", Callback.key)).catch(() => { });
				return;
			}
			if (String(shortcuts[index].author) !== String(event.senderID) && role < 1) {
				await api.answerCallbackQuery(event.callbackQueryID, getLang("onlyAdmin")).catch(() => { });
				return;
			}
			shortcuts.splice(index, 1);
			await threadsData.set(event.threadID, shortcuts, "data.shortcut");
			const list = shortcuts.length ? formatList(shortcuts, getLang) : getLang("empty");
			await api.editMessageText(
				Callback.threadID || event.threadID,
				Callback.messageID ?? event.messageID,
				`${getLang("deleted", Callback.key)}\n\n${list}`,
				{ reply_markup: { inline_keyboard: [] } }
			).catch(() => { });
			return;
		}
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`shortcut:${Callback.token}:${choice}`);
		if (Callback.choice !== "yes") {
			await api.editMessageText(event.threadID, event.messageID, `⌛ ${getLang("cancelled")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		const text = await applyShortcutConfirm({ entry: Callback, threadsData, event, getLang });
		await api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	},

	onChat: async function ({ event, message, threadsData, prefix }) {
		const body = String(event.body || "").trim();
		if (!body || body.startsWith(prefix)) return;
		const shortcuts = await threadsData.get(event.threadID, "data.shortcut", []);
		const found = (shortcuts || []).find(item => item.key.toLowerCase() === body.toLowerCase());
		if (!found) return;
		const attachments = (found.attachments || []).map(item => item.file_id).filter(Boolean);
		if (attachments.length) {
			await message.reply({ body: found.content || undefined, attachment: attachments });
		}
		else if (found.content) {
			await message.reply(found.content);
		}
		return undefined;
	}
};
