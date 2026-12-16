const {
	CustomError,
	TaskQueue,
	getPath,
	setPath,
	unsetPath,
	clone,
	getMentionName
} = require("../../utils.js");

module.exports = function (database, api) {
	const queue = new TaskQueue();

	function normalizeMember(member = {}) {
		return {
			userID: String(member.userID ?? member.id ?? ""),
			name: member.name || "",
			firstName: member.firstName || member.first_name || "",
			lastName: member.lastName || member.last_name || "",
			username: member.username || "",
			nickname: member.nickname || null,
			inGroup: member.inGroup !== false,
			count: Number(member.count || 0),
			permissionConfigDashboard: Boolean(member.permissionConfigDashboard)
		};
	}

	function normalizeMembers(raw = []) {
		const seen = new Map();
		for (const item of raw) {
			const member = normalizeMember(item);
			if (!member.userID) continue;
			seen.set(member.userID, { ...(seen.get(member.userID) || {}), ...member, count: Number(member.count || seen.get(member.userID)?.count || 0) });
		}
		return [...seen.values()];
	}

	function normalizeAdmins(raw = []) {
		return [...new Set(raw.map(item => String(item?.id ?? item?.userID ?? item)).filter(Boolean))];
	}

	function normalizeThread(threadID, threadInfo = {}) {
		const chat = threadInfo.chat || {};
		const isGroup = threadInfo.isGroup ?? ["group", "supergroup"].includes(threadInfo.chatType || chat.type);
		const members = normalizeMembers(threadInfo.members || threadInfo.userInfo || []);
		let threadName = threadInfo.threadName || threadInfo.name || chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(" ") || `Chat ${threadID}`;
		const adminIDs = normalizeAdmins(threadInfo.adminIDs || []);
		return {
			threadID: String(threadID),
			threadName,
			threadThemeID: threadInfo.threadThemeID || threadInfo.threadTheme?.id || null,
			emoji: threadInfo.emoji || null,
			adminIDs,
			imageSrc: threadInfo.imageSrc || null,
			approvalMode: threadInfo.approvalMode || false,
			members,
			memberCount: threadInfo.memberCount ?? threadInfo.participantCount ?? members.length,
			banned: {},
			settings: {
				sendWelcomeMessage: true,
				sendLeaveMessage: true,
				sendRankupMessage: false,
				customCommand: true
			},
			data: {},
			isGroup: Boolean(isGroup),
			chatType: threadInfo.chatType || chat.type || (isGroup ? "supergroup" : "private")
		};
	}

	async function save(threadID, updateData, mode, pathValue) {
		const id = String(threadID);
		let index = global.db.allThreadData.findIndex(item => String(item.threadID) === id);
		if (index === -1 && mode === "update") {
			await create_(id);
			index = global.db.allThreadData.findIndex(item => String(item.threadID) === id);
		}
		if (index === -1 && mode !== "create") {
			throw new CustomError({
				name: "THREAD_NOT_FOUND",
				message: `Can't find thread with threadID: ${threadID}`
			});
		}

		if (mode === "create") {
			const createdAt = new Date().toISOString();
			const thread = { ...updateData, createdAt, updatedAt: createdAt };
			global.db.allThreadData.push(thread);
			await database.upsert("threads", thread);
			return clone(thread);
		}

		if (mode === "update") {
			const oldData = global.db.allThreadData[index];
			let updated;
			if (Array.isArray(pathValue) && Array.isArray(updateData)) {
				updated = clone(oldData);
				pathValue.forEach((itemPath, itemIndex) => setPath(updated, itemPath, updateData[itemIndex]));
			}
			else if (pathValue) {
				updated = clone(oldData);
				setPath(updated, pathValue, updateData);
			}
			else {
				updated = { ...oldData, ...updateData };
			}
			updated.updatedAt = new Date().toISOString();
			global.db.allThreadData[index] = updated;
			await database.upsert("threads", updated);
			return clone(updated);
		}

		if (mode === "delete") {
			global.db.allThreadData.splice(index, 1);
			await database.remove("threads", id);
			return true;
		}
		return null;
	}

	async function create_(threadID, threadInfo) {
		const id = String(threadID);
		const existing = global.db.allThreadData.find(item => String(item.threadID) === id);
		if (existing) return clone(existing);

		const pending = global.client.database.creatingThreadData.find(item => item.threadID === id);
		if (pending) return pending.promise;

		const promise = (async () => {
			let info = threadInfo;
			if (!info && api?.getThreadInfo) {
				try {
					info = await api.getThreadInfo(id);
				}
				catch { }
			}
			const threadData = normalizeThread(id, info || {});
			// Ensure the bot is present as a member when known.
			const botID = global.TeleBot?.botID;
			if (botID && !threadData.members.some(member => member.userID === String(botID))) {
				threadData.members.push(normalizeMember({ userID: botID, name: global.TeleBot?.botInfo?.first_name || "Bot", inGroup: true, count: 0 }));
			}
			// Private chats get the other user as a member.
			if (!threadData.isGroup && Number(id) > 0 && !threadData.members.some(member => member.userID === id)) {
				const user = global.db.allUserData.find(item => String(item.userID) === id);
				if (user) threadData.members.push(normalizeMember({ userID: id, name: user.name, username: user.username || "", inGroup: true, count: 0 }));
			}
			return save(id, threadData, "create");
		})();

		global.client.database.creatingThreadData.push({ threadID: id, promise });
		try {
			return await promise;
		}
		finally {
			const index = global.client.database.creatingThreadData.findIndex(item => item.threadID === id);
			if (index !== -1) global.client.database.creatingThreadData.splice(index, 1);
		}
	}

	async function create(threadID, threadInfo) {
		return queue.push(() => create_(threadID, threadInfo));
	}

	async function refreshInfo(threadID, newThreadInfo) {
		return queue.push(async () => {
			const current = await get_(threadID);
			let info = newThreadInfo;
			if (!info && api?.getThreadInfo) {
				try {
					info = await api.getThreadInfo(threadID);
				}
				catch { }
			}
			if (!info) return current;
			const refreshed = normalizeThread(threadID, info);
			const mergedMembers = new Map();
			for (const member of current.members || []) mergedMembers.set(String(member.userID), normalizeMember(member));
			for (const member of refreshed.members) {
				const previous = mergedMembers.get(member.userID);
				mergedMembers.set(member.userID, {
					...(previous || {}),
					...member,
					count: previous?.count ?? member.count ?? 0
				});
			}
			const update = {
				threadName: refreshed.threadName || current.threadName,
				adminIDs: refreshed.adminIDs?.length ? refreshed.adminIDs : current.adminIDs,
				imageSrc: refreshed.imageSrc || current.imageSrc,
				emoji: refreshed.emoji ?? current.emoji,
				threadThemeID: refreshed.threadThemeID ?? current.threadThemeID,
				memberCount: refreshed.memberCount || current.memberCount,
				members: [...mergedMembers.values()],
				chatType: refreshed.chatType || current.chatType,
				isGroup: refreshed.isGroup
			};
			return save(threadID, update, "update");
		});
	}

	async function get_(threadID, pathValue, defaultValue) {
		const id = String(threadID);
		let threadData = global.db.allThreadData.find(item => String(item.threadID) === id);
		if (!threadData) threadData = await create_(id);
		if (pathValue) return clone(getPath(threadData, pathValue, defaultValue));
		return clone(threadData);
	}

	async function get(threadID, pathValue, defaultValue) {
		return queue.push(() => get_(threadID, pathValue, defaultValue));
	}

	async function getAll(pathValue, defaultValue) {
		return queue.push(() => {
			const data = clone(global.db.allThreadData);
			if (pathValue) {
				if (Array.isArray(pathValue))
					return data.map(item => pathValue.map((itemPath, index) => getPath(item, itemPath, defaultValue?.[index])));
				return data.map(item => getPath(item, pathValue, defaultValue));
			}
			return data;
		});
	}

	async function set(threadID, updateData, pathValue) {
		return queue.push(async () => {
			if (!pathValue && (typeof updateData != "object" || Array.isArray(updateData))) {
				throw new CustomError({
					name: "INVALID_UPDATE_DATA",
					message: "The second argument (updateData) must be an object when path is not provided"
				});
			}
			return save(threadID, updateData, "update", pathValue);
		});
	}

	async function deleteKey(threadID, pathValue) {
		return queue.push(async () => {
			if (typeof pathValue != "string") {
				throw new CustomError({ name: "INVALID_PATH", message: "The path must be a string" });
			}
			const keys = pathValue.split(".");
			if (keys.length === 1) {
				throw new CustomError({ name: "INVALID_PATH", message: `Can't delete root key "${pathValue}"` });
			}
			const parentPath = keys.slice(0, -1).join(".");
			const parent = await get_(threadID, parentPath);
			if (!parent || typeof parent != "object") {
				throw new CustomError({ name: "KEY_NOT_FOUND", message: `Can't find "${parentPath}"` });
			}
			unsetPath(parent, keys[keys.length - 1]);
			return save(threadID, parent, "update", parentPath);
		});
	}

	async function remove(threadID) {
		return queue.push(() => save(threadID, { threadID }, "delete"));
	}

	// Lightweight touch used by the handler to remember chat members.
	async function touchMember(threadID, user) {
		if (!user?.id) return null;
		const userInfo = {
			userID: String(user.id),
			name: typeof user.name == "string" && user.name ? user.name : getMentionName(user),
			firstName: user.first_name || user.firstName || "",
			lastName: user.last_name || user.lastName || "",
			username: user.username || "",
			inGroup: true
		};
		const thread = global.db.allThreadData.find(item => String(item.threadID) === String(threadID));
		if (!thread) return null;
		const member = normalizeMember(userInfo);
		const index = thread.members.findIndex(item => String(item.userID) === member.userID);
		if (index === -1) thread.members.push(member);
		else {
			thread.members[index] = { ...thread.members[index], ...member, count: thread.members[index].count ?? 0 };
		}
		await database.upsert("threads", { ...thread, updatedAt: new Date().toISOString() });
		return clone(thread.members.find(item => String(item.userID) === member.userID) || null);
	}

	return {
		existsSync: threadID => global.db.allThreadData.some(item => String(item.threadID) === String(threadID)),
		create,
		refreshInfo,
		getAll,
		get,
		set,
		deleteKey,
		remove,
		touchMember
	};
};
