const { getTime, findUserId, inlineKeyboard, randomString } = require("../../utils.js");

const MENU_TYPES = ["find", "info", "ban", "unban"];

async function showMenu({ message, event, getLang, commandName }) {
	const token = randomString(8);
	const rows = [];
	MENU_TYPES.forEach((type, index) => {
		const button = { text: getLang(`btn_${type}`), callback_data: `user:${token}:${type}` };
		if (index % 2 == 0) rows.push([button]);
		else rows[rows.length - 1].push(button);
	});
	const sent = await message.reply(getLang("menuTitle"), { reply_markup: inlineKeyboard(rows) });
	const messageID = sent?.message_id ?? sent?.messageID;
	if (messageID) {
		for (const type of MENU_TYPES) {
			global.TeleBot.onCallback.set(`user:${token}:${type}`, {
				commandName,
				author: event.senderID,
				token,
				type,
				messageID
			});
		}
	}
	return sent;
}

async function run({ args, usersData, message, event, prefix, getLang, commandName }) {
	const type = (args[0] || "").toLowerCase();

	if (!type) return showMenu({ message, event, getLang, commandName });

	if (type == "find" || type == "-f" || type == "search" || type == "-s") {
		const keyword = args.slice(1).join(" ");
		const all = await usersData.getAll();
		const result = all.filter(item => (item.name || "").toLowerCase().includes(keyword.toLowerCase()));
		const text = result.map(user => `- ${user.name} (${user.userID})`).join("\n");
		return message.reply(result.length ? getLang("userFound", result.length, keyword, text) : getLang("noUserFound", keyword));
	}

	if (type == "info") {
		const id = await findUserId({ args: args.slice(1), event, usersData }) || args[1];
		if (!id) return message.SyntaxError();
		const user = await usersData.get(id);
		return message.reply(getLang("info", user.userID, user.name, user.username || "-", user.exp || 0, user.money || 0, user.banned?.status ? `yes (${user.banned.reason || ""})` : "no"));
	}

	if (type == "ban" || type == "-b") {
		let uid = null;
		let reason = "";
		if (event.messageReply?.senderID) {
			uid = String(event.messageReply.senderID);
			reason = args.slice(1).join(" ");
		}
		else if (Object.keys(event.mentions || {}).length) {
			uid = String(Object.keys(event.mentions)[0]);
			reason = args.slice(1).join(" ").replace(event.mentions[uid], "").trim();
		}
		else if (args[1]) {
			uid = String(args[1]);
			reason = args.slice(2).join(" ");
		}
		if (!uid) return message.reply(`${getLang("uidRequired")} Usage: ${prefix}user ban <id> <reason>`);
		if (!reason.trim()) return message.reply(getLang("reasonRequired"));
		const user = await usersData.get(uid);
		if (user.banned?.status)
			return message.reply(getLang("userHasBanned", uid, user.name, user.banned.reason, user.banned.date));
		const date = getTime("DD/MM/YYYY HH:mm:ss");
		await usersData.set(uid, { banned: { status: true, reason: reason.trim(), date } });
		return message.reply(getLang("userBanned", uid, user.name, reason.trim(), date));
	}

	if (type == "unban" || type == "-u") {
		let uid = null;
		if (event.messageReply?.senderID) uid = String(event.messageReply.senderID);
		else if (Object.keys(event.mentions || {}).length) uid = String(Object.keys(event.mentions)[0]);
		else if (args[1]) uid = String(args[1]);
		if (!uid) return message.reply(getLang("uidRequiredUnban"));
		const user = await usersData.get(uid);
		if (!user.banned?.status) return message.reply(getLang("userNotBanned", uid, user.name));
		await usersData.set(uid, { banned: {} });
		return message.reply(getLang("userUnbanned", uid, user.name));
	}

	return message.SyntaxError();
}

module.exports = {
	config: {
		name: "user",
		aliases: ["users", "userinfo", "finduser"],
		version: "1.4",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "owner",
	},


	onStart: run,

	onCallback: async function (ctx) {
		const { Callback, message, event, getLang } = ctx;
		if (!MENU_TYPES.includes(Callback.type)) return;
		if (Callback.type == "info")
			return run({ ...ctx, args: ["info", String(event.senderID)] });
		return message.reply(getLang(`hint_${Callback.type}`));
	}
};
