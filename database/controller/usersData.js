const {
	CustomError,
	TaskQueue,
	getPath,
	setPath,
	unsetPath,
	clone
} = require("../../utils.js");

module.exports = function (database, api) {
	const queue = new TaskQueue();

	function fallbackName(userID) {
		return `User ${userID}`;
	}

	function normalizeInfo(userID, userInfo = {}) {
		return {
			userID: String(userID),
			name: userInfo.name || [userInfo.firstName, userInfo.lastName].filter(Boolean).join(" ") || userInfo.first_name || fallbackName(userID),
			firstName: userInfo.firstName || userInfo.first_name || "",
			lastName: userInfo.lastName || userInfo.last_name || "",
			username: userInfo.username || "",
			isBot: Boolean(userInfo.isBot ?? userInfo.is_bot),
			languageCode: userInfo.languageCode || userInfo.language_code || "",
			gender: userInfo.gender ?? 0,
			vanity: userInfo.vanity || "",
			exp: 0,
			money: 0,
			banned: {},
			settings: {},
			data: {}
		};
	}

	async function save(userID, updateData, mode, pathValue) {
		const id = String(userID);
		let index = global.db.allUserData.findIndex(item => String(item.userID) === id);
		if (index === -1 && mode === "update") {
			await create(id);
			index = global.db.allUserData.findIndex(item => String(item.userID) === id);
		}
		if (index === -1 && mode !== "create") {
			throw new CustomError({
				name: "USER_NOT_FOUND",
				message: `Can't find user with userID: ${userID}`
			});
		}

		if (mode === "create") {
			const createdAt = new Date().toISOString();
			const user = { ...updateData, createdAt, updatedAt: createdAt };
			global.db.allUserData.push(user);
			await database.upsert("users", user);
			return clone(user);
		}

		if (mode === "update") {
			const oldData = global.db.allUserData[index];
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
			global.db.allUserData[index] = updated;
			await database.upsert("users", updated);
			return clone(updated);
		}

		if (mode === "remove") {
			global.db.allUserData.splice(index, 1);
			await database.remove("users", id);
			return true;
		}
		return null;
	}

	async function create_(userID, userInfo) {
		const id = String(userID);
		const existing = global.db.allUserData.find(item => String(item.userID) === id);
		if (existing) return clone(existing);

		const pending = global.client.database.creatingUserData.find(item => item.userID === id);
		if (pending) return pending.promise;

		const promise = (async () => {
			let info = userInfo;
			if (!info && api?.getUserInfo) {
				try {
					info = (await api.getUserInfo(id))[id];
				}
				catch { }
			}
			const userData = normalizeInfo(id, info || {});
			return save(id, userData, "create");
		})();

		global.client.database.creatingUserData.push({ userID: id, promise });
		try {
			return await promise;
		}
		finally {
			const index = global.client.database.creatingUserData.findIndex(item => item.userID === id);
			if (index !== -1) global.client.database.creatingUserData.splice(index, 1);
		}
	}

	async function create(userID, userInfo) {
		return queue.push(() => create_(userID, userInfo));
	}

	async function refreshInfo(userID, updateInfo) {
		return queue.push(async () => {
			const user = await get_(userID);
			let info = updateInfo;
			if (!info && api?.getUserInfo) {
				try {
					info = (await api.getUserInfo(userID))[userID];
				}
				catch { }
			}
			if (!info) return user;
			const update = {};
			const name = info.name || [info.firstName, info.lastName].filter(Boolean).join(" ");
			if (name) update.name = name;
			if (info.firstName || info.first_name) update.firstName = info.firstName || info.first_name;
			if (info.lastName || info.last_name) update.lastName = info.lastName || info.last_name;
			if (info.username !== undefined) update.username = info.username || "";
			if (info.languageCode || info.language_code) update.languageCode = info.languageCode || info.language_code;
			return save(userID, update, "update");
		});
	}

	async function getName(userID, checkData = true) {
		const existing = global.db.allUserData.find(item => String(item.userID) === String(userID));
		if (existing?.name) return existing.name;
		if (checkData) return null;
		try {
			const refreshed = await refreshInfo(userID);
			return refreshed.name;
		}
		catch {
			return fallbackName(userID);
		}
	}

	function getNameInDB(userID) {
		return global.db.allUserData.find(item => String(item.userID) === String(userID))?.name || null;
	}

	async function getAvatarUrl(userID) {
		try {
			return await api.getUserAvatarUrl(userID);
		}
		catch {
			return "";
		}
	}

	async function get_(userID, pathValue, defaultValue) {
		const id = String(userID);
		let userData = global.db.allUserData.find(item => String(item.userID) === id);
		if (!userData) userData = await create_(id);
		if (pathValue) return clone(getPath(userData, pathValue, defaultValue));
		return clone(userData);
	}

	async function get(userID, pathValue, defaultValue) {
		return queue.push(() => get_(userID, pathValue, defaultValue));
	}

	async function getAll(pathValue, defaultValue) {
		return queue.push(() => {
			const data = clone(global.db.allUserData);
			if (pathValue) {
				if (Array.isArray(pathValue))
					return data.map(item => pathValue.map((itemPath, index) => getPath(item, itemPath, defaultValue?.[index])));
				return data.map(item => getPath(item, pathValue, defaultValue));
			}
			return data;
		});
	}

	async function set(userID, updateData, pathValue) {
		return queue.push(async () => {
			if (!pathValue && (typeof updateData != "object" || Array.isArray(updateData))) {
				throw new CustomError({
					name: "INVALID_UPDATE_DATA",
					message: "The second argument (updateData) must be an object when path is not provided"
				});
			}
			return save(userID, updateData, "update", pathValue);
		});
	}

	async function deleteKey(userID, pathValue) {
		return queue.push(async () => {
			if (typeof pathValue != "string") {
				throw new CustomError({ name: "INVALID_PATH", message: "The path must be a string" });
			}
			const keys = pathValue.split(".");
			if (keys.length === 1) {
				throw new CustomError({ name: "INVALID_PATH", message: `Can't delete root key "${pathValue}"` });
			}
			const parentPath = keys.slice(0, -1).join(".");
			const parent = await get_(userID, parentPath);
			if (!parent || typeof parent != "object") {
				throw new CustomError({ name: "KEY_NOT_FOUND", message: `Can't find "${parentPath}"` });
			}
			unsetPath(parent, keys[keys.length - 1]);
			return save(userID, parent, "update", parentPath);
		});
	}

	async function getMoney(userID) {
		return get(userID, "money", 0);
	}

	async function addMoney(userID, money) {
		return queue.push(async () => {
			const user = await get_(userID);
			return save(userID, Number(user.money || 0) + Number(money), "update", "money");
		});
	}

	async function subtractMoney(userID, money) {
		return queue.push(async () => {
			const user = await get_(userID);
			return save(userID, Number(user.money || 0) - Number(money), "update", "money");
		});
	}

	async function remove(userID) {
		return queue.push(() => save(userID, { userID }, "remove"));
	}

	return {
		existsSync: userID => global.db.allUserData.some(item => String(item.userID) === String(userID)),
		getName,
		getNameInDB,
		getAvatarUrl,
		create,
		refreshInfo,
		getAll,
		get,
		set,
		deleteKey,
		getMoney,
		addMoney,
		subtractMoney,
		remove
	};
};
