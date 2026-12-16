module.exports = {
	config: {
		name: "refresh",
		aliases: ["refreshinfo", "reloadinfo"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ message, event, threadsData, getLang }) {
		try {
			const info = await threadsData.refreshInfo(event.threadID);
			return message.reply(getLang("done", info.threadName || event.threadID, (info.adminIDs || []).length));
		}
		catch (error) {
			return message.reply(getLang("failed"));
		}
	}
};
