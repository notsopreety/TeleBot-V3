const { getTime } = require("../../utils.js");

module.exports = {
	config: {
		name: "logsbot",
		version: "1.4",
		author: "TeleBot-V3",
		envConfig: {
			allow: true
		},
		category: "events"
	},


	onStart: async ({ usersData, threadsData, event, api, getLang, envEvents, commandName }) => {
		if (envEvents?.[commandName]?.allow === false) return;
		const botID = String(api.getCurrentUserID() || global.TeleBot.botID || "");
		const addedBot = event.logMessageType == "log:subscribe" && (event.logMessageData?.addedParticipants || []).some(item => String(item.userFbId) === botID);
		const removedBot = event.logMessageType == "log:unsubscribe" && String(event.logMessageData?.leftParticipantFbId || "") === botID;
		if (!addedBot && !removedBot) return;
		if (String(event.author) === botID) return;

		return async function () {
			let text = getLang("title");
			const authorName = await usersData.getName(event.author).catch(() => null) || event.author;
			let threadName = event.threadName || "";
			if (addedBot) {
				text += getLang("added", authorName);
				try {
					threadName = (await api.getThreadInfo(event.threadID)).threadName || threadName;
				}
				catch { }
			}
			else if (removedBot) {
				text += getLang("kicked", authorName);
				const threadData = await threadsData.get(event.threadID).catch(() => null);
				threadName = threadData?.threadName || threadName;
			}
			text += getLang("footer", event.author, threadName, event.threadID, getTime("DD/MM/YYYY HH:mm:ss"));
			for (const adminID of global.TeleBot.config.adminBot || []) {
				try {
					await api.sendMessage(text, adminID);
				}
				catch { }
			}
		};
	}
};
