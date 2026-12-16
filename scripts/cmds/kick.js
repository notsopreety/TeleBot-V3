const { findUserId } = require("../../utils.js");

module.exports = {
	config: {
		name: "kick",
		aliases: ["kickuser", "kickmember"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ message, event, args, threadsData, usersData, api, getLang }) {
		let target = null;
		if (event.messageReply?.senderID) target = String(event.messageReply.senderID);
		else if (Object.keys(event.mentions || {}).length) target = String(Object.keys(event.mentions)[0]);
		else target = await findUserId({ args, event, usersData });
		if (!target) return message.reply(getLang("notFoundTarget"));
		if (String(target) === String(event.senderID)) return message.reply(getLang("cantSelfKick"));

		const thread = await threadsData.get(event.threadID);
		if ((thread.adminIDs || []).map(String).includes(String(target)))
			return message.reply(getLang("cantKickAdmin"));

		const user = await usersData.get(target).catch(() => null);
		try {
			await api.kickUser(target, event.threadID);
		}
		catch {
			return message.reply(getLang("needAdmin"));
		}
		return message.reply(getLang("kicked", user?.name || target));
	}
};
