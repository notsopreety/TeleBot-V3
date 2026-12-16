const { getTime } = require("../../utils.js");

// One leave can surface through several updates at once (service message +
// chat_member); only announce the first one per user per chat.
const recentLeaves = new Map();
function seenLeaveRecently(key) {
	const now = Date.now();
	const previous = recentLeaves.get(key);
	recentLeaves.set(key, now);
	if (recentLeaves.size > 500) {
		for (const [k, v] of recentLeaves) {
			if (now - v > 15000) recentLeaves.delete(k);
		}
	}
	return previous != null && now - previous < 15000;
}

module.exports = {
	config: {
		name: "leave",
		version: "1.4",
		author: "TeleBot-V3",
		category: "events"
	},


	onStart: async ({ threadsData, message, event, usersData, getLang }) => {
		if (event.logMessageType != "log:unsubscribe") return;
		return async function () {
			const { threadID } = event;
			if (!event.isGroup) return;
			const threadData = await threadsData.get(threadID).catch(() => null);
			if (!threadData || threadData.settings?.sendLeaveMessage == false) return;
			const leftID = String(event.logMessageData?.leftParticipantFbId || "");
			if (!leftID || leftID === String(global.TeleBot.botID)) return;
			if (seenLeaveRecently(`${threadID}:${leftID}`)) return;

			const userName = await usersData.getName(leftID).catch(() => null) || event.targetUser?.name || event.logMessageData?.leftParticipant?.name || leftID;
			const hours = Number(getTime("HH"));
			const session = hours <= 10 ? getLang("session1")
				: hours <= 12 ? getLang("session2")
					: hours <= 18 ? getLang("session3")
						: getLang("session4");
			const type = leftID === String(event.author) ? getLang("leaveType1") : getLang("leaveType2");
			let leaveMessage = threadData.data?.leaveMessage || getLang("defaultLeaveMessage");
			leaveMessage = leaveMessage
				.replace(/\{userNameTag\}/g, userName)
				.replace(/\{userName\}/g, userName)
				.replace(/\{type\}/g, type)
				.replace(/\{threadName\}|\{boxName\}/g, threadData.threadName || "")
				.replace(/\{time\}/g, String(hours))
				.replace(/\{session\}/g, session);
			const form = { body: leaveMessage };
			if (threadData.data?.leaveAttachment?.length) form.attachment = threadData.data.leaveAttachment;
			if (leaveMessage.includes("{userNameTag}")) form.mentions = [{ id: leftID, tag: userName, name: userName }];
			await message.send(form).catch(() => { });
		};
	}
};
