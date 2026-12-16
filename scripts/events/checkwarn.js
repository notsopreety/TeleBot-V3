module.exports = {
	config: {
		name: "checkwarn",
		version: "1.3",
		author: "TeleBot-V3",
		category: "events"
	},


	onStart: async ({ threadsData, message, event, api, getLang }) => {
		if (event.logMessageType != "log:subscribe") return;
		return async function () {
			const { threadID } = event;
			const threadData = await threadsData.get(threadID).catch(() => null);
			if (!threadData) return;
			const warnList = threadData.data?.warn || [];
			const bannedList = threadData.data?.banned_ban || [];
			const maxWarn = Number(global.TeleBot.configCommands?.envCommands?.warn?.maxWarn || 3);
			for (const user of event.logMessageData?.addedParticipants || []) {
				const uid = String(user.userFbId || "");
				const warned = warnList.find(item => String(item.uid) === uid);
				const banned = bannedList.find(item => String(item.id) === uid);
				const reachedLimit = (warned?.list?.length || 0) >= maxWarn || Boolean(banned);
				if (!reachedLimit) continue;
				await message.send({
					body: getLang("warn", user.fullName, uid, global.utils.getPrefix(threadID)),
					mentions: [{ id: uid, tag: user.fullName, name: user.fullName }]
				}).catch(() => { });
				try {
					await api.removeUserFromGroup(uid, threadID);
				}
				catch {
					await message.send(getLang("needPermission")).catch(() => { });
				}
			}
		};
	}
};
