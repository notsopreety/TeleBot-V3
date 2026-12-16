const { getTime, inlineKeyboard, randomString } = require("../../utils.js");

const MENU_TYPES = ["find", "info", "ban", "unban"];

async function showMenu({ message, event, getLang, commandName }) {
	const token = randomString(8);
	const rows = [];
	MENU_TYPES.forEach((type, index) => {
		const button = { text: getLang(`btn_${type}`), callback_data: `thread:${token}:${type}` };
		if (index % 2 == 0) rows.push([button]);
		else rows[rows.length - 1].push(button);
	});
	const sent = await message.reply(getLang("menuTitle"), { reply_markup: inlineKeyboard(rows) });
	const messageID = sent?.message_id ?? sent?.messageID;
	if (messageID) {
		for (const type of MENU_TYPES) {
			global.TeleBot.onCallback.set(`thread:${token}:${type}`, {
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

async function run({ args, threadsData, message, role, event, getLang, commandName }) {
	const type = (args[0] || "").toLowerCase();

	if (!type) return showMenu({ message, event, getLang, commandName });

	if (type == "find" || type == "search" || type == "-f" || type == "-s") {
		if (role < 2) return message.SyntaxError();
		let all = await threadsData.getAll();
		let keyword = args.slice(1).join(" ");
		if (["-j", "-joined"].includes(args[1])) {
			const botID = String(global.TeleBot.botID || "");
			all = all.filter(thread => (thread.members || []).some(member => String(member.userID) === botID && member.inGroup !== false));
			keyword = args.slice(2).join(" ");
		}
		const result = all.filter(item => item.isGroup && (item.threadName || "").toLowerCase().includes(keyword.toLowerCase()));
		const text = result.map(item => `- ${item.threadName} (${item.threadID})`).join("\n");
		return message.reply(result.length ? getLang("found", result.length, keyword, text) : getLang("notFound", keyword));
	}

	if (type == "ban" || type == "-b") {
		if (role < 2) return message.SyntaxError();
		let tid = String(event.threadID);
		let reason = args.slice(1).join(" ");
		if (/^-?\d+$/.test(String(args[1] || ""))) {
			tid = String(args[1]);
			reason = args.slice(2).join(" ");
		}
		if (!reason.trim()) return message.reply(getLang("missingReason"));
		const thread = await threadsData.get(tid);
		if (thread.banned?.status)
			return message.reply(getLang("hasBanned", tid, thread.threadName, thread.banned.reason, thread.banned.date));
		const date = getTime("DD/MM/YYYY HH:mm:ss");
		await threadsData.set(tid, { banned: { status: true, reason: reason.trim(), date } });
		return message.reply(getLang("banned", tid, thread.threadName, reason.trim(), date));
	}

	if (type == "unban" || type == "-u") {
		if (role < 2) return message.SyntaxError();
		const tid = /^-?\d+$/.test(String(args[1] || "")) ? String(args[1]) : String(event.threadID);
		const thread = await threadsData.get(tid);
		if (!thread.banned?.status) return message.reply(getLang("notBanned", tid, thread.threadName));
		await threadsData.set(tid, { banned: {} });
		return message.reply(getLang("unbanned", tid, thread.threadName));
	}

	if (type == "info" || type == "-i") {
		const tid = /^-?\d+$/.test(String(args[1] || "")) ? String(args[1]) : String(event.threadID);
		const thread = await threadsData.get(tid);
		const total = (thread.members || []).reduce((sum, member) => sum + Number(member.count || 0), 0);
		const created = thread.createdAt ? ` (${thread.createdAt})` : "";
		return message.reply(getLang("info", tid, thread.threadName, thread.chatType || (thread.isGroup ? "group" : "private"), (thread.members || []).length, (thread.adminIDs || []).length, total, created));
	}

	return message.SyntaxError();
}

module.exports = {
	config: {
		name: "thread",
		aliases: ["thr", "threads"],
		version: "1.5",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "owner",
	},


	onStart: run,

	onCallback: async function (ctx) {
		const { Callback, message, getLang } = ctx;
		if (!MENU_TYPES.includes(Callback.type)) return;
		if (Callback.type == "info" || Callback.type == "unban")
			return run({ ...ctx, args: [Callback.type] });
		return message.reply(getLang(`hint_${Callback.type}`));
	}
};
