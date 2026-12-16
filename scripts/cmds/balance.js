const { formatNumber } = require("../../utils.js");

module.exports = {
	config: {
		name: "balance",
		aliases: ["bal", "money", "wallet"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "economy",
	},


	onStart: async function ({ message, event, usersData, getLang }) {
		let targetID = String(event.senderID);
		if (event.messageReply?.senderID) targetID = String(event.messageReply.senderID);
		else if (Object.keys(event.mentions || {}).length) targetID = Object.keys(event.mentions)[0];
		const target = await usersData.get(targetID);
		return message.reply(getLang("balance", target.name || targetID, formatNumber(Number(target.money || 0))));
	}
};
