const { getTime, findUserId, inlineKeyboard, randomString } = require("../../utils.js");

function bannedListText(dataBanned, getLang) {
	if (!dataBanned.length) return getLang("noData");
	const lines = [];
	for (let index = 0; index < dataBanned.length; index++) {
		const item = dataBanned[index];
		lines.push(getLang("content", index + 1, item.name || item.id, item.id, item.reason || getLang("noReason"), item.date || ""));
	}
	return getLang("listBanned", lines.join("\n"));
}

module.exports = {
	config: {
		name: "ban",
		aliases: ["banuser", "banmember", "blockuser"],
		version: "1.4",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ message, event, args, threadsData, usersData, api, getLang }) {
		const thread = await threadsData.get(event.threadID);
		const dataBanned = [...(await threadsData.get(event.threadID, "data.banned_ban", []))];

		async function resolveTarget(fromArgs) {
			let id = await findUserId({ args: fromArgs, event, usersData });
			if (id) return id;
			if (event.messageReply?.senderID) return String(event.messageReply.senderID);
			const mentionID = Object.keys(event.mentions || {})[0];
			if (mentionID) return String(mentionID);
			if (/^\d+$/.test(String(fromArgs[0] || ""))) return String(fromArgs[0]);
			return null;
		}

		if (args[0] == "unban") {
			const target = await resolveTarget(args.slice(1));
			if (!target) return message.reply(getLang("notFoundTargetUnban"));
			const index = dataBanned.findIndex(item => String(item.id) === String(target));
			if (index == -1) return message.reply(getLang("userNotBanned", target));
			dataBanned.splice(index, 1);
			await threadsData.set(event.threadID, dataBanned, "data.banned_ban");
			try {
				await global.TeleBot.rawApi.unbanChatMember({ chat_id: Number(event.threadID), user_id: Number(target) });
			}
			catch { }
			const member = (thread.members || []).find(item => String(item.userID) === String(target));
			const userName = member?.name || (await usersData.getName(target)) || getLang("noName");
			return message.reply(getLang("unbannedSuccess", userName));
		}

		if (args[0] == "check") {
			if (!dataBanned.length) return undefined;
			for (const user of dataBanned) {
				if ((thread.members || []).some(member => String(member.userID) === String(user.id) && member.inGroup)) {
					try {
						await api.removeUserFromGroup(user.id, event.threadID);
						await message.reply(getLang("bannedKick", user.name || user.id, user.id, user.reason || getLang("noReason"), user.date || ""));
					}
					catch {
						await message.reply(getLang("needAdminToKick", user.name || user.id, user.id));
					}
				}
			}
			return undefined;
		}

		if (args[0] == "list") {
			return message.reply(bannedListText(dataBanned, getLang));
		}

		let target = null;
		let reason = "";
		if (event.messageReply?.senderID) {
			target = String(event.messageReply.senderID);
			reason = args.join(" ");
		}
		else if (Object.keys(event.mentions || {}).length) {
			target = String(Object.keys(event.mentions)[0]);
			reason = args.join(" ").replace(event.mentions[target], "").trim();
		}
		else if (/^\d+$/.test(String(args[0] || ""))) {
			target = String(args[0]);
			reason = args.slice(1).join(" ");
		}
		if (!target) {
			const token = randomString(8);
			const sent = await message.reply(getLang("notFoundTarget"), {
				reply_markup: inlineKeyboard([[{ text: getLang("btnListBanned"), callback_data: `ban:${token}:list` }]])
			});
			if (sent?.message_id) {
				global.TeleBot.onCallback.set(`ban:${token}:list`, {
					commandName: "ban",
					author: event.senderID,
					token,
					threadID: String(event.threadID),
					messageID: sent.message_id
				});
			}
			return sent;
		}
		if (String(target) === String(event.senderID))
			return message.reply(getLang("cantSelfBan"));
		if ((thread.adminIDs || []).map(String).includes(String(target)))
			return message.reply(getLang("cantBanAdmin"));
		if (dataBanned.some(item => String(item.id) === String(target)))
			return message.reply(getLang("existedBan"));

		reason = reason.replace(/\s+/g, " ").trim() || getLang("noReason");
		const targetUser = await usersData.get(target).catch(() => null);
		const name = targetUser?.name || getLang("noName");
		dataBanned.push({ id: String(target), name, reason, bannedBy: String(event.senderID), date: getTime("DD/MM/YYYY HH:mm:ss") });
		await threadsData.set(event.threadID, dataBanned, "data.banned_ban");
		try {
			await api.removeUserFromGroup(target, event.threadID);
		}
		catch {
			await message.reply(getLang("needAdmin"));
		}
		return message.reply(getLang("bannedSuccess", name));
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		Callback.delete?.();
		const threadID = Callback.threadID || event.threadID;
		const dataBanned = [...(await threadsData.get(threadID, "data.banned_ban", []))];
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, bannedListText(dataBanned, getLang), {
			reply_markup: { inline_keyboard: [] }
		}).catch(() => { });
	}
};
