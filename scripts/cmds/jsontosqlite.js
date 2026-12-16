const fs = require("fs");
const path = require("path");

const COLLECTIONS = [
	["users", "userID"],
	["threads", "threadID"],
	["global", "key"],
	["dashboard", "key"]
];

module.exports = {
	config: {
		name: "jsontosqlite",
		aliases: ["jsontosql", "json2sqlite"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ message, usersData, threadsData, globalData, dashBoardData, getLang }) {
		const loadAll = async (controller, fallback) => {
			try {
				if (controller?.getAll) {
					const data = await controller.getAll();
					if (Array.isArray(data)) return data;
				}
			}
			catch { }
			return Array.isArray(fallback) ? fallback : [];
		};

		const data = {
			users: await loadAll(usersData, global.db.allUserData),
			threads: await loadAll(threadsData, global.db.allThreadData),
			global: await loadAll(globalData, global.db.allGlobalData),
			dashboard: await loadAll(dashBoardData, global.db.allDashBoardData)
		};

		const tmpDir = path.join(__dirname, "tmp");
		fs.mkdirSync(tmpDir, { recursive: true });
		const filename = `telebot-${Date.now()}.sqlite`;
		const file = path.join(tmpDir, filename);

		try {
			try {
				await global.db.database?.flush?.();
			}
			catch { }

			const { DatabaseSync } = require("node:sqlite");
			const db = new DatabaseSync(file);
			try {
				db.exec(`
					CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, data TEXT NOT NULL);
					CREATE TABLE IF NOT EXISTS threads (id TEXT PRIMARY KEY, data TEXT NOT NULL);
					CREATE TABLE IF NOT EXISTS global (id TEXT PRIMARY KEY, data TEXT NOT NULL);
					CREATE TABLE IF NOT EXISTS dashboard (id TEXT PRIMARY KEY, data TEXT NOT NULL);
				`);
				db.exec("BEGIN");
				try {
					for (const [collection, key] of COLLECTIONS) {
						const statement = db.prepare(`INSERT INTO ${collection} (id, data) VALUES (?, ?)`);
						for (const document of data[collection])
							statement.run(String(document[key]), JSON.stringify(document));
					}
					db.exec("COMMIT");
				}
				catch (error) {
					db.exec("ROLLBACK");
					throw error;
				}
			}
			finally {
				db.close();
			}

			const currentType = global.TeleBot?.config?.database?.type || global.db.database?.type || "json";
			await message.reply({
				body: getLang("success", data.users.length, data.threads.length, data.global.length, data.dashboard.length, currentType),
				attachment: { type: "document", buffer: fs.readFileSync(file), filename }
			});
			return undefined;
		}
		catch (error) {
			return message.reply(getLang("error", error.message || error));
		}
		finally {
			for (const target of [file, `${file}-journal`, `${file}-wal`, `${file}-shm`]) {
				try {
					fs.unlinkSync(target);
				}
				catch { }
			}
		}
	}
};
