const log = require("../../logger/log.js");

module.exports = async function (usersData, threadsData, event) {
	const { threadID, senderID } = event;
	if (threadID != null && String(threadID) !== "") {
		try {
			if (!global.temp.createThreadDataError.includes(String(threadID))) {
				if (!global.db.allThreadData.some(thread => String(thread.threadID) === String(threadID))) {
					const threadData = await threadsData.create(threadID, {
						chat: event.chat,
						threadName: event.threadName,
						isGroup: event.isGroup,
						chatType: event.chat?.type,
						adminIDs: event.adminIDs || [],
						members: event.knownMembers || []
					});
					log.info("DATABASE", `New chat: ${threadID} | ${threadData.threadName}`);
				}
			}
		}
		catch (error) {
			if (error.name != "DATA_ALREADY_EXISTS") {
				if (!global.temp.createThreadDataError.includes(String(threadID)))
					global.temp.createThreadDataError.push(String(threadID));
				log.err("DATABASE", `Can't create thread ${threadID}`, error);
			}
		}
	}

	if (senderID != null && String(senderID) !== "") {
		try {
			const exists = global.db.allUserData.some(user => String(user.userID) === String(senderID));
			if (!exists) {
				const userData = await usersData.create(senderID, event.userInfo);
				log.info("DATABASE", `New user: ${senderID} | ${userData.name}`);
			}
			else if (event.userInfo) {
				const existing = global.db.allUserData.find(user => String(user.userID) === String(senderID));
				const expectedName = event.userInfo.name;
				if (expectedName && existing.name !== expectedName)
					await usersData.refreshInfo(senderID, event.userInfo).catch(() => { });
				if (event.userInfo.username && existing.username !== event.userInfo.username)
					await usersData.refreshInfo(senderID, event.userInfo).catch(() => { });
			}
		}
		catch (error) {
			if (error.name != "DATA_ALREADY_EXISTS")
				log.err("DATABASE", `Can't create user ${senderID}`, error);
		}
	}

	// Remember members and count messages in this chat (used by /count).
	if (event.type == "message" || event.type == "message_reply" || event.type == "edited_message") {
		try {
			const thread = global.db.allThreadData.find(item => String(item.threadID) === String(threadID));
			if (thread && senderID) {
				const member = thread.members.find(item => String(item.userID) === String(senderID));
				if (member) member.count = Number(member.count || 0) + 1;
				else {
					thread.members.push({
						userID: String(senderID),
						name: event.userInfo?.name || `User ${senderID}`,
						firstName: event.userInfo?.firstName || event.userInfo?.first_name || "",
						lastName: event.userInfo?.lastName || event.userInfo?.last_name || "",
						username: event.userInfo?.username || "",
						nickname: null,
						inGroup: true,
						count: 1,
						permissionConfigDashboard: false
					});
				}
				await global.db.database.upsert("threads", { ...thread, updatedAt: new Date().toISOString() });
			}
		}
		catch (error) {
			log.err("DATABASE", "Can't update thread member count", error);
		}
	}
};
