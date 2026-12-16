module.exports = {
	config: {
		name: "unsend",
		aliases: ["unsendmsg", "delmsg", "deletemsg"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "admin",
	},


	onStart: async function ({ message, event, getLang }) {
		if (!event.messageReply) return message.reply(getLang("missing"));
		const botID = String(global.TeleBot.botID || "");
		if (String(event.messageReply.senderID) !== botID && !event.messageReply.from?.is_bot)
			return message.reply(getLang("notBot"));
		try {
			await message.unsend(event.messageReply.messageID);
			return message.reply(getLang("done"));
		}
		catch (error) {
			return message.reply(`❌ ${error.message}`);
		}
	}
};
