const { sleep, formatNumber, inlineKeyboard, randomString } = require("../../utils.js");

function listLines(groups) {
	return groups.map(item => `- ${item.groupName} (${(item.threadIDs || []).length} chat(s))`).join("\n");
}

module.exports = {
	config: {
		name: "sendnoti",
		aliases: ["snoti", "sendnotification"],
		version: "1.5",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "admin",
	},


	onStart: async function ({ message, event, args, usersData, api, getLang, role, commandName }) {
		const { threadID, senderID } = event;
		const sub = String(args[0] || "").toLowerCase();
		const groups = [...(await usersData.get(senderID, "data.groupsSendNoti", []))];
		const groupName = args.slice(1).join(" ").split("|")[0].trim();

		async function save() {
			await usersData.set(senderID, groups, "data.groupsSendNoti");
		}

		if (!args.length) {
			const token = randomString(8);
			const sent = await message.reply(getLang("menuTitle"), {
				reply_markup: inlineKeyboard([
					[{ text: getLang("btnCreate"), callback_data: `sendnoti:${token}:create` }],
					[
						{ text: getLang("btnList"), callback_data: `sendnoti:${token}:list` },
						{ text: getLang("btnHelp"), callback_data: `sendnoti:${token}:help` }
					]
				])
			});
			if (sent?.message_id) {
				for (const action of ["create", "list", "help"])
					global.TeleBot.onCallback.set(`sendnoti:${token}:${action}`, {
						commandName,
						author: event.senderID,
						token,
						action
					});
			}
			return sent;
		}

		if (sub == "create") {
			const name = args.slice(1).join(" ").trim();
			if (!name) return message.reply(getLang("missingGroupName"));
			if (groups.some(item => item.groupName === name))
				return message.reply(getLang("groupNameExists", name));
			const group = { groupName: name, groupID: String(Date.now()), createdAt: new Date().toISOString(), creator: String(senderID), threadIDs: [] };
			groups.push(group);
			await save();
			return message.reply(getLang("createdGroup", name, group.groupID));
		}

		if (sub == "list") {
			if (!groups.length) return message.reply(getLang("emptyList"));
			return message.reply(getLang("showList", listLines(groups)));
		}

		if (sub == "info") {
			const group = groups.find(item => item.groupName === groupName);
			if (!group) return message.reply(getLang("groupNameNotExists", groupName));
			const chats = (group.threadIDs || []).join("\n");
			return message.reply(getLang("groupInfo", group.groupName, group.groupID, group.createdAt, chats || "-"));
		}

		if (sub == "add") {
			const group = groups.find(item => item.groupName === groupName);
			if (!group) return message.reply(getLang("groupNameNotExists", groupName));
			if (role < 1) return message.reply(getLang("notAdmin"));
			if (!group.threadIDs.includes(String(threadID))) group.threadIDs.push(String(threadID));
			await save();
			return message.reply(getLang("added", groupName));
		}

		if (sub == "delete") {
			const group = groups.find(item => item.groupName === groupName);
			if (!group) return message.reply(getLang("groupNameNotExists", groupName));
			if (String(group.creator) !== String(senderID)) return message.reply(getLang("notAdmin"));
			if (!group.threadIDs.includes(String(threadID))) return message.reply(getLang("notInGroup", groupName));
			group.threadIDs = group.threadIDs.filter(id => String(id) !== String(threadID));
			await save();
			return message.reply(getLang("deleted", groupName));
		}

		if (sub == "remove") {
			const index = groups.findIndex(item => item.groupName === groupName);
			if (index == -1) return message.reply(getLang("groupNameNotExists", groupName));
			if (String(groups[index].creator) !== String(senderID)) return message.reply(getLang("notAdmin"));
			groups.splice(index, 1);
			await save();
			return message.reply(getLang("removed", groupName));
		}

		if (sub == "send") {
			const separator = args.join(" ").indexOf("|");
			if (separator == -1) return message.reply(getLang("missingGroupNameToSend"));
			const name = args.join(" ").slice(0, separator).replace(/^send\s+/i, "").trim();
			const text = args.join(" ").slice(separator + 1).trim();
			const group = groups.find(item => item.groupName === name);
			if (!group) return message.reply(getLang("groupNameNotExists", name));
			if (!(group.threadIDs || []).length) return message.reply(getLang("groupIsEmpty", name));
			await message.reply(getLang("sending", group.threadIDs.length));
			let success = 0;
			let failed = 0;
			for (const chatID of group.threadIDs) {
				try {
					await api.sendMessage(text, chatID);
					success++;
				}
				catch {
					failed++;
				}
				await sleep(250);
			}
			return message.reply(getLang("success", success, name, failed));
		}

		return message.SyntaxError();
	},

	onCallback: async function ({ Callback, event, api, usersData, getLang }) {
		for (const action of ["create", "list", "help"])
			global.TeleBot.onCallback.delete(`sendnoti:${Callback.token}:${action}`);
		let text;
		if (Callback.action == "list") {
			const groups = [...(await usersData.get(event.senderID, "data.groupsSendNoti", []))];
			text = groups.length ? getLang("showList", listLines(groups)) : getLang("emptyList");
		}
		else if (Callback.action == "create")
			text = getLang("menuCreateHint");
		else
			text = getLang("menuHelp");
		await api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
