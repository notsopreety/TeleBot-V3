module.exports = {
	config: {
		name: "tid",
		aliases: ["threadid", "chatid", "groupid"],
		version: "1.2",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "info",
	},

	onStart: async function ({ message, event }) {
		return message.reply(`\`${event.threadID}\``);
	}
};
