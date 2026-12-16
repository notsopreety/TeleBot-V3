const {
	CustomError,
	TaskQueue,
	getPath,
	setPath,
	unsetPath,
	clone
} = require("../../utils.js");

function createKeyStore(database, collection, globalArrayKey) {
	const queue = new TaskQueue();

	function list() {
		return global.db[globalArrayKey];
	}

	async function save(key, updateData, mode, pathValue) {
		const all = list();
		const index = all.findIndex(item => item.key === key);
		if (index === -1 && mode === "update") {
			throw new CustomError({
				name: "KEY_NOT_FOUND",
				message: `Can't find data with key: "${key}"`
			});
		}

		if (mode === "create") {
			const createdAt = new Date().toISOString();
			const record = { ...updateData, createdAt, updatedAt: createdAt };
			all.push(record);
			await database.upsert(collection, record);
			return clone(record);
		}

		if (mode === "update") {
			const oldData = all[index];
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
			all[index] = updated;
			await database.upsert(collection, updated);
			return clone(updated);
		}

		if (mode === "remove") {
			if (index !== -1) all.splice(index, 1);
			await database.remove(collection, key);
			return true;
		}
		return null;
	}

	async function create_(key, data) {
		if (typeof key != "string") {
			throw new CustomError({ name: "INVALID_KEY", message: "The first argument (key) must be a string" });
		}
		if (data == undefined) {
			throw new CustomError({ name: "INVALID_DATA", message: "The second argument (data) must not be undefined" });
		}
		const existing = list().find(item => item.key === key);
		if (existing) return clone(existing);
		const record = { ...data, key };
		if (!Object.prototype.hasOwnProperty.call(record, "data")) {
			throw new CustomError({ name: "INVALID_DATA", message: "The data must have a property \"data\"" });
		}
		return save(key, record, "create");
	}

	async function create(key, data) {
		return queue.push(() => create_(key, data));
	}

	async function get_(key, pathValue, defaultValue) {
		let record = list().find(item => item.key === key);
		if (!record) {
			if (defaultValue !== undefined) {
				const createData = {};
				if (pathValue) setPath(createData, pathValue, clone(defaultValue));
				else createData.data = clone(defaultValue);
				record = await create_(key, createData);
			}
			else return undefined;
		}
		if (pathValue) return clone(getPath(record, pathValue, defaultValue));
		return clone(record);
	}

	async function get(key, pathValue, defaultValue) {
		return queue.push(() => get_(key, pathValue, defaultValue));
	}

	async function getAll(pathValue, defaultValue) {
		return queue.push(() => {
			const data = clone(list());
			if (pathValue) {
				if (Array.isArray(pathValue))
					return data.map(item => pathValue.map((itemPath, index) => getPath(item, itemPath, defaultValue?.[index])));
				return data.map(item => getPath(item, pathValue, defaultValue));
			}
			return data;
		});
	}

	async function set(key, updateData, pathValue) {
		return queue.push(async () => {
			if (!pathValue && (typeof updateData != "object" || Array.isArray(updateData))) {
				throw new CustomError({
					name: "INVALID_UPDATE_DATA",
					message: "The second argument (updateData) must be an object when path is not provided"
				});
			}
			return save(key, updateData, "update", pathValue);
		});
	}

	async function deleteKey(key, pathValue) {
		return queue.push(async () => {
			if (typeof pathValue != "string") {
				throw new CustomError({ name: "INVALID_PATH", message: "The path must be a string" });
			}
			const keys = pathValue.split(".");
			if (keys.length === 1) {
				throw new CustomError({ name: "INVALID_PATH", message: `Can't delete root key "${pathValue}"` });
			}
			const parentPath = keys.slice(0, -1).join(".");
			const parent = await get_(key, parentPath);
			if (!parent || typeof parent != "object") {
				throw new CustomError({ name: "KEY_NOT_FOUND", message: `Can't find "${parentPath}"` });
			}
			unsetPath(parent, keys[keys.length - 1]);
			return save(key, parent, "update", parentPath);
		});
	}

	async function remove(key) {
		return queue.push(() => save(key, { key }, "remove"));
	}

	return {
		existsSync: key => list().some(item => item.key === key),
		create,
		getAll,
		get,
		set,
		deleteKey,
		remove
	};
}

module.exports = createKeyStore;
