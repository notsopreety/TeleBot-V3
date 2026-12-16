const { findUserId } = require("../../utils.js");

module.exports = {
	config: {
		name: "adduser",
		aliases: ["addusr", "addmember", "inviteuser"],
		version: "1.5",
		author: "TeleBot-V3",
		countDown: 5,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ message, event, args, threadsData, usersData, api, getLang }) {
		const targetID = await findUserId({ args, event, usersData });
		if (!targetID) return message.reply(getLang("missing"));
		const thread = await threadsData.get(event.threadID);
		const member = (thread.members || []).find(item => String(item.userID) === String(targetID));
		const user = await usersData.get(targetID).catch(() => null);
		const name = user?.name || member?.name || targetID;
		if (member?.inGroup) return message.reply(getLang("alreadyInGroup", name));
		try {
			await global.TeleBot.rawApi.unbanChatMember({ chat_id: Number(event.threadID), user_id: Number(targetID) });
		}
		catch { }
		try {
			const link = await api.createChatInviteLink(event.threadID, { name: `invite-${targetID}` });
			return message.reply(getLang("invite", name, link.invite_link));
		}
		catch {
			return message.reply(getLang("notFound"));
		}
	}
};
