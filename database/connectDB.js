const fs = require("fs");
const path = require("path");
const log = require("../logger/log.js");

const DATA_DIR = path.join(__dirname, "data");
const COLLECTIONS = {
	users: { key: "userID", file: "usersData.json" },
	threads: { key: "threadID", file: "threadsData.json" },
	global: { key: "key", file: "globalData.json" },
	dashboard: { key: "key", file: "dashboardData.json" }
};

function ensureDataDir() {
	fs.mkdirSync(DATA_DIR, { recursive: true });
}

class JsonDatabase {
	constructor() {
		this.type = "json";
		this.cache = {};
		this.timers = {};
		this._tmpSeq = 0;
	}

	load(collection) {
		ensureDataDir();
		const file = path.join(DATA_DIR, COLLECTIONS[collection].file);
		if (!fs.existsSync(file)) return [];
		try {
			const data = JSON.parse(fs.readFileSync(file, "utf-8"));
			return Array.isArray(data) ? data : [];
		}
		catch (error) {
			log.error("DATABASE", `Invalid JSON in ${file}, starting with an empty collection`, error);
			return [];
		}
	}

	async upsert(collection, document) {
		const meta = COLLECTIONS[collection];
		const list = this.cache[collection] || (this.cache[collection] = this.load(collection));
		const id = String(document[meta.key]);
		const index = list.findIndex(item => String(item[meta.key]) === id);
		if (index === -1) list.push(document);
		else list[index] = document;
		this.schedule(collection);
		return document;
	}

	async remove(collection, id) {
		const meta = COLLECTIONS[collection];
		const list = this.cache[collection] || (this.cache[collection] = this.load(collection));
		const index = list.findIndex(item => String(item[meta.key]) === String(id));
		if (index !== -1) list.splice(index, 1);
		this.schedule(collection);
	}

	async replaceAll(collection, documents) {
		this.cache[collection] = documents;
		this.schedule(collection);
	}

	schedule(collection) {
		if (this.timers[collection]) return;
		this.timers[collection] = setTimeout(() => {
			this.timers[collection] = null;
			this.flush(collection);
		}, 150);
	}

	flush(collection) {
		ensureDataDir();
		const collections = collection ? [collection] : Object.keys(COLLECTIONS);
		for (const name of collections) {
			if (!this.cache[name]) continue;
			const file = path.join(DATA_DIR, COLLECTIONS[name].file);
			// Unique temp names: concurrent flushes (timer + explicit) must
			// never rename each other's temp file away (ENOENT race).
			const tmp = `${file}.${process.pid}.${++this._tmpSeq}.tmp`;
			try {
				fs.writeFileSync(tmp, JSON.stringify(this.cache[name], null, 2), "utf-8");
				fs.renameSync(tmp, file);
			}
			catch (error) {
				log.error("DATABASE", `Can't write ${file}`, error);
			}
		}
	}

	async close() {
		for (const timer of Object.values(this.timers)) clearTimeout(timer);
		this.timers = {};
		this.flush();
	}
}

class SqliteDatabase {
	constructor(database) {
		this.type = "sqlite";
		this.database = database;
	}

	static available() {
		try {
			require("node:sqlite");
			return true;
		}
		catch {
			return false;
		}
	}

	static open(file) {
		const { DatabaseSync } = require("node:sqlite");
		ensureDataDir();
		const db = new DatabaseSync(file);
		db.exec(`
			CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, data TEXT NOT NULL);
			CREATE TABLE IF NOT EXISTS threads (id TEXT PRIMARY KEY, data TEXT NOT NULL);
			CREATE TABLE IF NOT EXISTS global (id TEXT PRIMARY KEY, data TEXT NOT NULL);
			CREATE TABLE IF NOT EXISTS dashboard (id TEXT PRIMARY KEY, data TEXT NOT NULL);
		`);
		return new SqliteDatabase(db);
	}

	load(collection) {
		const rows = this.database.prepare(`SELECT data FROM ${collection}`).all();
		return rows.map(row => JSON.parse(row.data));
	}

	async upsert(collection, document) {
		const meta = COLLECTIONS[collection];
		const id = String(document[meta.key]);
		this.database.prepare(`INSERT INTO ${collection} (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data`)
			.run(id, JSON.stringify(document));
		return document;
	}

	async remove(collection, id) {
		this.database.prepare(`DELETE FROM ${collection} WHERE id = ?`).run(String(id));
	}

	async replaceAll(collection, documents) {
		const meta = COLLECTIONS[collection];
		this.database.exec("BEGIN");
		try {
			this.database.prepare(`DELETE FROM ${collection}`).run();
			const statement = this.database.prepare(`INSERT INTO ${collection} (id, data) VALUES (?, ?)`);
			for (const document of documents)
				statement.run(String(document[meta.key]), JSON.stringify(document));
			this.database.exec("COMMIT");
		}
		catch (error) {
			this.database.exec("ROLLBACK");
			throw error;
		}
	}

	flush() { }

	async close() {
		try {
			this.database.close();
		}
		catch { }
	}
}

async function connectDB() {
	const config = global.TeleBot?.config?.database || {};
	const type = config.type || "json";
	if (type === "sqlite") {
		if (!SqliteDatabase.available()) {
			log.warn("DATABASE", "node:sqlite is not available on this Node version, falling back to JSON");
			return new JsonDatabase();
		}
		const file = path.join(DATA_DIR, "telebot.sqlite");
		const db = SqliteDatabase.open(file);
		log.success("DATABASE", `Connected to SQLite: ${file.replace(process.cwd(), ".")}`);
		return db;
	}
	log.success("DATABASE", "Using JSON storage in ./database/data");
	return new JsonDatabase();
}

module.exports = { connectDB, COLLECTIONS };
