const { getTime } = require("../../utils.js");

// A join can surface through several updates at once (service message +
// chat_member); only announce the first one per user per chat.
const recentWelcomes = new Map();
function seenWelcomeRecently(key) {
	const now = Date.now();
	const previous = recentWelcomes.get(key);
	recentWelcomes.set(key, now);
	if (recentWelcomes.size > 500) {
		for (const [k, v] of recentWelcomes) {
			if (now - v > 15000) recentWelcomes.delete(k);
		}
	}
	return previous != null && now - previous < 15000;
}

function sessionName(hours) {
	if (hours <= 10) return "morning";
	if (hours <= 12) return "noon";
	if (hours <= 18) return "afternoon";
	return "evening";
}

module.exports = {
	config: {
		name: "welcome",
		version: "1.7",
		author: "TeleBot-V3",
		category: "events"
	},


	onStart: async ({ threadsData, message, event, api, getLang }) => {
		if (event.logMessageType != "log:subscribe") return;
		const isBotAdded = event.logMessageData?.botAdded || (event.logMessageData?.addedParticipants || []).some(item => String(item.userFbId) === String(global.TeleBot.botID));
		const fromChatMember = event.updateType == "my_chat_member" || event.updateType == "chat_member";

		return async function () {
			const { threadID } = event;
			if (!event.isGroup) return;
			const threadData = await threadsData.get(threadID).catch(() => null);
			if (!threadData) return;

			// Bot added via chat_member update: greet the group.
			if (isBotAdded && fromChatMember) {
				const prefix = global.utils.getPrefix(threadID);
				await message.send(getLang("welcomeMessage", prefix)).catch(() => { });
				return;
			}
			if (isBotAdded) return; // service messages for the bot itself are handled above
			if (threadData.settings?.sendWelcomeMessage == false) return;

			const added = (event.logMessageData?.addedParticipants || []).filter(item => String(item.userFbId) !== String(global.TeleBot.botID));
			if (!added.length) return;

			const banned = threadData.data?.banned_ban || [];
			const userNames = [];
			const mentions = [];
			for (const user of added) {
				if (banned.some(item => String(item.id) === String(user.userFbId))) continue;
				if (seenWelcomeRecently(`${threadID}:${user.userFbId}`)) continue;
				userNames.push(user.fullName);
				mentions.push({ id: user.userFbId, tag: user.fullName, name: user.fullName });
			}
			if (!userNames.length) return;

			const hours = Number(getTime("HH"));
			const session = hours <= 10 ? getLang("session1")
				: hours <= 12 ? getLang("session2")
					: hours <= 18 ? getLang("session3")
						: getLang("session4");
			const multiple = userNames.length > 1 ? getLang("multiple2") : getLang("multiple1");
			let welcomeMessage = threadData.data?.welcomeMessage || getLang("defaultWelcomeMessage");
			welcomeMessage = welcomeMessage
				.replace(/\{userNameTag\}/g, userNames.join(", "))
				.replace(/\{userName\}/g, userNames.join(", "))
				.replace(/\{boxName\}|\{threadName\}/g, threadData.threadName || "")
				.replace(/\{multiple\}/g, multiple)
				.replace(/\{session\}/g, session);

			const form = { body: welcomeMessage };
			if (threadData.data?.welcomeAttachment?.length) form.attachment = threadData.data.welcomeAttachment;
			if (welcomeMessage.includes("{userNameTag}")) form.mentions = mentions;
			await message.send(form).catch(() => { });
		};
	}
};
