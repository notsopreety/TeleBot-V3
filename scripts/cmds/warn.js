const { getTime, inlineKeyboard, randomString } = require("../../utils.js");

async function warnedListText(warnList, usersData, getLang, prefix) {
	const lines = [];
	for (const user of warnList) {
		const name = await usersData.getName(user.uid).catch(() => null) || user.uid;
		lines.push(`${name} (${user.uid}): ${(user.list || []).length}`);
	}
	return lines.length ? getLang("list", lines.join("\n"), prefix) : getLang("listEmpty");
}

async function bannedByWarnText(warnList, usersData, maxWarn, getLang) {
	const lines = [];
	for (const user of warnList) {
		if ((user.list || []).length >= maxWarn) {
			const name = await usersData.getName(user.uid).catch(() => null) || user.uid;
			lines.push(`${name} (${user.uid})`);
		}
	}
	return lines.length ? getLang("listBan", lines.join("\n")) : getLang("listBanEmpty");
}

function menuKeyboard(token, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnListWarned"), callback_data: `warn:${token}:list` },
		{ text: getLang("btnListBan"), callback_data: `warn:${token}:listban` }
	]]);
}

module.exports = {
	config: {
		name: "warn",
		aliases: ["warning", "warnings", "warnuser"],
		version: "1.8",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "admin",
		envConfig: {
			maxWarn: 3
		}
	},


	onStart: async function ({ message, api, event, args, threadsData, usersData, prefix, role, getLang, envCommands, commandName }) {
		const { threadID, senderID } = event;
		const maxWarn = Number(envCommands[commandName]?.maxWarn || 3);
		let warnList = [...(await threadsData.get(threadID, "data.warn", []))];

		if (!args[0]) {
			const token = randomString(8);
			const sent = await message.reply(getLang("menu"), { reply_markup: menuKeyboard(token, getLang) });
			if (sent?.message_id) {
				for (const action of ["list", "listban"]) {
					global.TeleBot.onCallback.set(`warn:${token}:${action}`, {
						commandName: "warn",
						author: senderID,
						token,
						action,
						threadID: String(threadID),
						messageID: sent.message_id
					});
				}
			}
			return sent;
		}

		async function saveWarn() {
			await threadsData.set(threadID, warnList, "data.warn");
		}

		async function resolveTarget(extraArgs = []) {
			if (event.messageReply?.senderID) return String(event.messageReply.senderID);
			const mentionID = Object.keys(event.mentions || {})[0];
			if (mentionID) return String(mentionID);
			const candidate = String(extraArgs[0] || args[1] || "");
			if (/^\d+$/.test(candidate)) return candidate;
			return null;
		}

		switch (args[0]) {
			case "list": {
				return message.reply(await warnedListText(warnList, usersData, getLang, prefix));
			}
			case "listban": {
				return message.reply(await bannedByWarnText(warnList, usersData, maxWarn, getLang));
			}
			case "check":
			case "info": {
				const target = await resolveTarget(args.slice(1)) || String(senderID);
				const record = warnList.find(item => String(item.uid) === String(target));
				if (!record || !(record.list || []).length)
					return message.reply(getLang("noData"));
				const name = await usersData.getName(target).catch(() => null) || target;
				const details = record.list.map((item, index) => `${index + 1}. ${item.reason} (${item.date})`).join("\n");
				return message.reply(`${getLang("infoLine", name, target, (record.list || []).length)}\n${details}`);
			}
			case "unban": {
				if (role < 1) return message.reply(getLang("noPermission"));
				const target = await resolveTarget(args.slice(1));
				if (!target) return message.reply(getLang("invalidUid2"));
				const index = warnList.findIndex(item => String(item.uid) === String(target));
				if (index == -1 || (warnList[index].list || []).length < maxWarn)
					return message.reply(getLang("notBanned", target));
				warnList.splice(index, 1);
				await saveWarn();
				// Remove from the ban list as well.
				const banned = [...(await threadsData.get(threadID, "data.banned_ban", []))];
				const bannedIndex = banned.findIndex(item => String(item.id) === String(target));
				if (bannedIndex != -1) {
					banned.splice(bannedIndex, 1);
					await threadsData.set(threadID, banned, "data.banned_ban");
				}
				try {
					await global.TeleBot.rawApi.unbanChatMember({ chat_id: Number(threadID), user_id: Number(target) });
				}
				catch { }
				const name = await usersData.getName(target).catch(() => null) || target;
				return message.reply(getLang("unbanSuccess", name, target));
			}
			case "unwarn": {
				if (role < 1) return message.reply(getLang("noPermission2"));
				const target = await resolveTarget(args.slice(1));
				if (!target) return message.reply(getLang("invalidUid3"));
				const record = warnList.find(item => String(item.uid) === String(target));
				if (!record?.list?.length) return message.reply(getLang("noData2", target));
				let warnNumber = Number.parseInt(String(args[2] || args[1] || ""), 10);
				if (Number.isNaN(warnNumber) || warnNumber < 1)
					warnNumber = record.list.length;
				if (warnNumber > record.list.length)
					return message.reply(getLang("notEnoughWarn", target, record.list.length));
				record.list.splice(warnNumber - 1, 1);
				if (!record.list.length) warnList = warnList.filter(item => String(item.uid) !== String(target));
				await saveWarn();
				const name = await usersData.getName(target).catch(() => null) || target;
				return message.reply(getLang("unwarnSuccess", warnNumber, name, target));
			}
			case "reset": {
				if (role < 1) return message.reply(getLang("noPermission3"));
				warnList = [];
				await saveWarn();
				return message.reply(getLang("resetWarnSuccess"));
			}
			default: {
				if (role < 1) return message.reply(getLang("noPermission4"));
				const target = await resolveTarget(args);
				if (!target) return message.reply(getLang("invalidUid4"));
				const reason = args.join(" ").replace(/\s+/g, " ").trim();
				let record = warnList.find(item => String(item.uid) === String(target));
				if (!record) {
					record = { uid: String(target), list: [] };
					warnList.push(record);
				}
				const cleanReason = reason || "No reason";
				record.list.push({ reason: cleanReason, date: getTime("DD/MM/YYYY HH:mm:ss"), by: String(senderID) });
				await saveWarn();

				const user = await usersData.get(target).catch(() => null);
				const name = user?.name || target;
				const count = record.list.length;
				const date = getTime("DD/MM/YYYY HH:mm:ss");

				if (count >= maxWarn) {
					const banned = [...(await threadsData.get(threadID, "data.banned_ban", []))];
					if (!banned.some(item => String(item.id) === String(target))) {
						banned.push({ id: String(target), name, reason: cleanReason, bannedBy: String(senderID), date });
						await threadsData.set(threadID, banned, "data.banned_ban");
					}
					try {
						await api.removeUserFromGroup(target, threadID);
					}
					catch {
						return message.reply(getLang("noPermission5"));
					}
					return message.reply(getLang("warnSuccess", name, count, target, cleanReason, date, prefix));
				}
				return message.reply(getLang("warnSuccess2", name, count, target, cleanReason, date, maxWarn - count));
			}
		}
		return undefined;
	},

	onCallback: async function ({ Callback, event, threadsData, usersData, api, getLang, envCommands, commandName, prefix }) {
		const threadID = Callback.threadID || event.threadID;
		const maxWarn = Number(envCommands[commandName]?.maxWarn || 3);
		const warnList = [...(await threadsData.get(threadID, "data.warn", []))];
		const text = Callback.action == "listban"
			? await bannedByWarnText(warnList, usersData, maxWarn, getLang)
			: await warnedListText(warnList, usersData, getLang, prefix);
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, text, {
			reply_markup: menuKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
