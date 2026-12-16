const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const log = require("../logger/log.js");

function sessionToken() {
	const password = global.TeleBot?.config?.dashBoard?.password || process.env.DASHBOARD_PASSWORD || "change-me";
	return crypto.createHmac("sha256", password).update("telebot-v3-session").digest("hex");
}

function parseCookies(header = "") {
	const out = {};
	for (const part of String(header).split(";")) {
		const index = part.indexOf("=");
		if (index == -1) continue;
		out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
	}
	return out;
}

function isAuthed(req) {
	const expected = sessionToken();
	const cookies = parseCookies(req.headers.cookie);
	const provided = cookies.telebot_session || "";
	if (!provided) return false;
	try {
		return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
	}
	catch {
		return false;
	}
}

function redactConfig(config) {
	const clone = JSON.parse(JSON.stringify(config || {}));
	if (clone.telegramBotToken) clone.telegramBotToken = "***";
	if (clone.externalApis) {
		if (clone.externalApis.openAiApiKey) clone.externalApis.openAiApiKey = "***";
		if (clone.externalApis.openWeatherApiKey) clone.externalApis.openWeatherApiKey = "***";
	}
	return clone;
}

const GBAN_PATH = path.join(__dirname, "..", "database", "data", "gban.json");

function readGban() {
	try {
		const raw = JSON.parse(fs.readFileSync(GBAN_PATH, "utf8"));
		if (Array.isArray(raw)) return raw;
		if (Array.isArray(raw?.banned)) return raw.banned;
		return [];
	}
	catch {
		return [];
	}
}

function writeGban(banned) {
	fs.mkdirSync(path.dirname(GBAN_PATH), { recursive: true });
	fs.writeFileSync(GBAN_PATH, JSON.stringify(banned, null, 2));
}

async function startDashboard() {
	const config = global.TeleBot.config || {};
	const port = Number(config.dashBoard?.port || config.serverUptime?.port || 3001);
	const app = express();
	app.use(express.json({ limit: "1mb" }));
	app.use(express.urlencoded({ extended: false }));

	if (config.optionsTelegram?.webhook?.enable) {
		try {
			const { webhookCallback } = require("node-telegram-bot-api");
			const bot = global.TeleBot.bot;
			if (bot) {
				const route = config.optionsTelegram.webhook.path || "/telegram-webhook";
				const secret = config.optionsTelegram.webhook.secretToken || undefined;
				app.post(route, webhookCallback(bot, { secretToken: secret }));
				log.info("DASHBOARD", `Telegram webhook mounted at ${route}`);
			}
		}
		catch (error) {
			log.err("DASHBOARD", "Failed to mount webhook", error);
		}
	}

	app.get("/uptime", (req, res) => {
		res.json({
			status: "ok",
			uptime: Math.floor(process.uptime()),
			uptimeMs: Date.now() - (global.TeleBot.startTime || Date.now())
		});
	});

	app.get("/api/me", (req, res) => res.json({ authed: isAuthed(req) }));

	app.post("/api/login", (req, res) => {
		const expected = config.dashBoard?.password || process.env.DASHBOARD_PASSWORD || "change-me";
		const provided = String(req.body?.password || "");
		const ok = provided.length === expected.length && crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
		if (!ok) return res.status(401).json({ error: "Invalid password" });
		res.setHeader("Set-Cookie", `telebot_session=${sessionToken()}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}`);
		return res.json({ ok: true });
	});

	app.post("/api/logout", (req, res) => {
		res.setHeader("Set-Cookie", "telebot_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
		return res.json({ ok: true });
	});

	app.use("/api", (req, res, next) => {
		if (!isAuthed(req)) return res.status(401).json({ error: "Unauthorized" });
		return next();
	});

	app.get("/api/stats", async (req, res) => {
		const analytics = await global.db.globalData.get("analytics", "data", {}).catch(() => ({}));
		res.json({
			users: global.db.allUserData.length,
			threads: global.db.allThreadData.length,
			groups: global.db.allThreadData.filter(thread => thread.isGroup).length,
			commands: global.TeleBot.commands.size,
			events: global.TeleBot.eventCommands.size,
			uptime: Math.floor(process.uptime()),
			analytics
		});
	});

	app.get("/api/analytics", async (req, res) => {
		try {
			const analytics = await global.db.globalData.get("analytics", "data", {}).catch(() => ({}));
			let top = [];
			if (Array.isArray(analytics)) {
				top = analytics.map(item => typeof item == "string"
					? { name: item, count: 1 }
					: { name: String(item?.name ?? item?.command ?? ""), count: Number(item?.count ?? item?.value ?? 0) || 0 })
					.filter(item => item.name);
			}
			else if (analytics && typeof analytics == "object") {
				top = Object.entries(analytics).map(([name, count]) => ({ name, count: Number(count) || 0 }));
			}
			top.sort((a, b) => b.count - a.count);
			return res.json({ top, total: top.reduce((sum, item) => sum + item.count, 0) });
		}
		catch (error) {
			return res.status(500).json({ error: error.message });
		}
	});

	app.get("/api/users", (req, res) => {
		const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
		const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
		const search = String(req.query.q || "").toLowerCase();
		let all = global.db.allUserData;
		if (search) all = all.filter(user => String(user.name || "").toLowerCase().includes(search) || String(user.userID).includes(search));
		const start = (page - 1) * limit;
		res.json({ total: all.length, page, limit, items: all.slice(start, start + limit) });
	});

	app.post("/api/users/:id", async (req, res) => {
		try {
			const id = String(req.params.id);
			const action = String(req.body?.action || "");
			if (action == "ban") {
				await global.db.usersData.set(id, { banned: { status: true, reason: String(req.body.reason || "Banned from dashboard"), date: new Date().toISOString() } });
			}
			else if (action == "unban") {
				await global.db.usersData.set(id, { banned: {} });
			}
			else if (action == "money" || action == "exp") {
				const value = Number(req.body.value || 0);
				if (!Number.isFinite(value)) return res.status(400).json({ error: "Invalid value" });
				await global.db.usersData.set(id, { [action]: value });
			}
			else {
				return res.status(400).json({ error: "Unknown action" });
			}
			res.json({ ok: true });
		}
		catch (error) {
			res.status(500).json({ error: error.message });
		}
	});

	app.get("/api/threads", (req, res) => {
		const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
		const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
		const search = String(req.query.q || "").toLowerCase();
		let all = global.db.allThreadData;
		if (search) all = all.filter(thread => String(thread.threadName || "").toLowerCase().includes(search) || String(thread.threadID).includes(search));
		const start = (page - 1) * limit;
		res.json({ total: all.length, page, limit, items: all.slice(start, start + limit) });
	});

	app.get("/api/threads/:id", async (req, res) => {
		try {
			const id = String(req.params.id);
			// threadsData.get() auto-creates missing threads, so check existence first for a real 404.
			const exists = typeof global.db.threadsData.existsSync == "function"
				? global.db.threadsData.existsSync(id)
				: global.db.allThreadData.some(thread => String(thread.threadID) === id);
			if (!exists) return res.status(404).json({ error: "Thread not found" });
			const thread = await global.db.threadsData.get(id);
			if (!thread) return res.status(404).json({ error: "Thread not found" });
			return res.json(thread);
		}
		catch (error) {
			return res.status(500).json({ error: error.message });
		}
	});

	app.post("/api/threads/:id", async (req, res) => {
		try {
			const id = String(req.params.id);
			const body = req.body || {};
			const action = String(body.action || "");
			let handled = false;
			let updated = null;
			if (action == "ban") {
				await global.db.threadsData.set(id, { banned: { status: true, reason: String(body.reason || "Banned from dashboard"), date: new Date().toISOString() } });
				handled = true;
			}
			else if (action == "unban") {
				await global.db.threadsData.set(id, { banned: {} });
				handled = true;
			}
			const messageFields = [
				["welcomeMessage", "data.welcomeMessage"],
				["leaveMessage", "data.leaveMessage"],
				["rankupMessage", "data.rankup.message"],
				["sendWelcomeMessage", "settings.sendWelcomeMessage"],
				["sendLeaveMessage", "settings.sendLeaveMessage"],
				["sendRankupMessage", "settings.sendRankupMessage"]
			];
			for (const [key, pathValue] of messageFields) {
				if (!Object.prototype.hasOwnProperty.call(body, key)) continue;
				const raw = body[key];
				const value = key.startsWith("send")
					? (typeof raw == "string" ? raw.toLowerCase() == "true" : Boolean(raw))
					: String(raw ?? "");
				updated = await global.db.threadsData.set(id, value, pathValue);
				handled = true;
			}
			if (!handled) return res.status(400).json({ error: "Unknown action" });
			if (updated) return res.json(updated);
			return res.json({ ok: true });
		}
		catch (error) {
			return res.status(500).json({ error: error.message });
		}
	});

	app.get("/api/gban", (req, res) => res.json({ banned: readGban() }));

	app.post("/api/gban", (req, res) => {
		try {
			const userId = String(req.body?.userId || "").trim();
			if (!userId) return res.status(400).json({ error: "Missing userId" });
			const action = String(req.body?.action || "");
			let banned = readGban();
			if (action == "ban") {
				const entry = { userId, reason: String(req.body.reason || ""), banTime: new Date().toISOString() };
				const index = banned.findIndex(item => String(item?.userId) === userId);
				if (index == -1) banned.push(entry);
				else banned[index] = entry;
			}
			else if (action == "unban") {
				banned = banned.filter(item => String(item?.userId) !== userId);
			}
			else {
				return res.status(400).json({ error: "Unknown action" });
			}
			writeGban(banned);
			return res.json({ banned });
		}
		catch (error) {
			return res.status(500).json({ error: error.message });
		}
	});

	app.get("/api/commands", (req, res) => {
		const banned = global.TeleBot.configCommands?.commandBanned || {};
		const commands = [...global.TeleBot.commands.values()].map(command => ({
			name: command.config.name,
			aliases: command.config.aliases || [],
			category: command.config.category,
			role: typeof command.config.role == "object" ? command.config.role?.onStart ?? 0 : command.config.role ?? 0,
			countDown: command.config.countDown ?? 1,
			banned: Array.isArray(banned) ? banned.includes(command.config.name) : Boolean(banned[command.config.name])
		}));
		res.json({ commands });
	});

	app.post("/api/commands/:name", async (req, res) => {
		try {
			const name = String(req.params.name);
			const banned = Boolean(req.body?.banned);
			const configCommands = global.TeleBot.configCommands;
			if (!configCommands.commandBanned || typeof configCommands.commandBanned != "object" || Array.isArray(configCommands.commandBanned))
				configCommands.commandBanned = {};
			if (banned) configCommands.commandBanned[name] = "Banned from dashboard";
			else delete configCommands.commandBanned[name];
			fs.writeFileSync(global.client.dirConfigCommands, JSON.stringify(configCommands, null, 2));
			global.client.commandBanned = configCommands.commandBanned;
			res.json({ ok: true });
		}
		catch (error) {
			res.status(500).json({ error: error.message });
		}
	});

	app.get("/api/config", (req, res) => res.json({ config: redactConfig(global.TeleBot.config) }));

	app.post("/api/restart", async (req, res) => {
		res.json({ ok: true, message: "Restarting..." });
		setTimeout(() => process.exit(2), 300);
	});

	const publicDir = path.join(__dirname, "public");
	app.use(express.static(publicDir));
	app.get("*", (req, res) => {
		if (req.path.startsWith("/api")) return res.status(404).json({ error: "Not found" });
		return res.sendFile(path.join(publicDir, "index.html"));
	});

	return new Promise((resolve) => {
		const server = app.listen(port, () => {
			log.success("DASHBOARD", `Dashboard listening on http://localhost:${port}`);
			resolve(server);
		});
	});
}

module.exports = { startDashboard };
