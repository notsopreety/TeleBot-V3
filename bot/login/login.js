const { Bot } = require("node-telegram-bot-api");
const log = require("../../logger/log.js");
const { createApi } = require("../apiAdapter.js");

function transportOptions() {
	const transport = global.TeleBot?.config?.optionsTelegram?.transport || {};
	const allowed = ["apiRoot", "timeoutMs", "maxRetries", "retryBackoffMs", "maxRetryAfterMs", "rateLimit"];
	const out = {};
	for (const key of allowed) {
		if (transport[key] !== undefined) out[key] = transport[key];
	}
	return out;
}

function ensureBot() {
	if (global.TeleBot?.bot) return { bot: global.TeleBot.bot, api: global.TeleBot.api };
	const token = String(global.TeleBot?.config?.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "").trim();
	if (!token) {
		throw new Error("Missing Telegram bot token. Set telegramBotToken in config.json or TELEGRAM_BOT_TOKEN");
	}
	if (!/^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(token)) {
		throw new Error("telegramBotToken in config.json looks like a placeholder or is malformed. Paste the real token from @BotFather (format: 123456789:AA...). If you lost it, use /revoke in @BotFather to issue a new one.");
	}
	const bot = new Bot(token, transportOptions());
	const api = createApi(bot);
	global.TeleBot.bot = bot;
	global.TeleBot.api = api;
	global.TeleBot.rawApi = bot.api;
	log.info("TELEGRAM", "Bot client created");
	return { bot, api };
}

async function initBot() {
	const { bot, api } = ensureBot();
	await bot.init();
	const info = bot.botInfo;
	if (info) {
		global.TeleBot.botInfo = info;
		global.TeleBot.botID = String(info.id);
		global.TeleBot.botUsername = info.username || "";
		global.TeleBot.bot = bot;
		global.TeleBot.api = api;
		if (!global.TeleBot.__loginLogged) {
			global.TeleBot.__loginLogged = true;
			log.success("TELEGRAM", `Logged in as @${info.username} (${info.id})`);
		}
	}
	return { bot, api };
}

async function publishCommands() {
	const TeleBot = global.TeleBot;
	if (!TeleBot?.config?.optionsTelegram?.setMyCommands) return;
	const commands = [];
	const seen = new Set();
	for (const command of TeleBot.commands.values()) {
		const name = String(command.config.name || "").toLowerCase();
		if (!/^[a-z0-9_]{1,32}$/.test(name) || seen.has(name)) continue;
		const role = typeof command.config.role == "number" ? command.config.role : command.config.role?.onStart;
		if (role != null && Number(role) > 0) continue;
		seen.add(name);
		const description = String(command.config.description?.en || command.config.description || name).slice(0, 256);
		commands.push({ command: name, description });
	}
	if (!commands.length) return;
	try {
		await TeleBot.rawApi.setMyCommands({ commands });
		log.success("TELEGRAM", `Published ${commands.length} commands to Telegram`);
	}
	catch (error) {
		log.err("TELEGRAM", "Can't setMyCommands", error);
	}
}

async function resolveStartOffset(rawApi) {
	const client = rawApi || global.TeleBot.rawApi;
	let seed = 0;
	try {
		const stored = await global.db.globalData?.get("telegram-offset", "data", 0);
		seed = Number(stored || 0);
	}
	catch { }
	const config = global.TeleBot?.config?.optionsTelegram || {};
	if (config.skipBacklogOnStart === false || !client?.getUpdates) return seed;
	try {
		// offset -1 returns only the latest pending update: jumping past it
		// discards everything that arrived while the bot was offline.
		const pending = await client.getUpdates({ offset: -1, limit: 1, timeout: 0 });
		if (Array.isArray(pending) && pending.length) {
			const latest = pending[pending.length - 1].update_id;
			if (latest != null && latest + 1 > seed) {
				log.warn("POLLING", `Skipping pending updates received while offline (latest id ${latest})`);
				return latest + 1;
			}
		}
	}
	catch (error) {
		log.warn("POLLING", "Could not check pending updates, starting from stored offset", error);
	}
	return seed;
}

let lastOffset = 0;
let offsetDirty = false;

async function flushOffset() {
	if (!offsetDirty) return;
	try {
		await global.db.globalData?.set("telegram-offset", lastOffset, "data");
		offsetDirty = false;
	}
	catch { }
}

global.TeleBot.__flushOffset = flushOffset;

async function startPolling(handleUpdate) {
	const { bot, api } = await initBot();
	if (global.TeleBot.__handlerAttached) return { bot, api };
	global.TeleBot.__handlerAttached = true;

	lastOffset = await resolveStartOffset(bot.api);
	const flushTimer = setInterval(() => { flushOffset().catch(() => { }); }, 5000);
	flushTimer.unref?.();

	bot.use(async (ctx, next) => {
		// Dispatch concurrently: the long-poll pump yields updates one by one,
		// so awaiting a slow command (download, AI, fetch) here would stall
		// every later update behind it. Database writes stay safe because the
		// data controllers serialize through their own task queues.
		const updateID = ctx?.update?.update_id;
		handleUpdate(ctx)
			.catch((error) => log.err("HANDLER", "Unhandled update error", error))
			.finally(() => {
				if (typeof updateID == "number" && updateID + 1 > lastOffset) {
					lastOffset = updateID + 1;
					offsetDirty = true;
				}
			});
		await next();
	});

	bot.catch((error) => {
		log.err("TELEGRAM", "Bot error boundary", error);
	});

	await publishCommands();

	const options = global.TeleBot.config?.optionsTelegram?.polling || {};
	const allowedUpdates = global.TeleBot.config?.optionsTelegram?.allowedUpdates;
	log.info("POLLING", `Long polling: timeout=${options.timeout ?? 30}s limit=${options.limit ?? 100} retry=${options.retry !== false} updates=${allowedUpdates ? allowedUpdates.join(",") : "telegram-defaults"}`);
	const promise = bot.startPolling(undefined, {
		allowedUpdates: global.TeleBot.config?.optionsTelegram?.allowedUpdates,
		timeout: options.timeout ?? 30,
		limit: options.limit ?? 100,
		offset: lastOffset || undefined,
		retry: options.retry !== false,
		onError: (error) => log.err("POLLING", "Polling error", error)
	}).catch((error) => {
		if (!global.TeleBot.__stopping) log.err("POLLING", "Polling stopped with error", error);
		throw error;
	});

	log.success("TELEGRAM", "Bot is now receiving updates");
	return { bot, api, promise };
}

module.exports = { ensureBot, initBot, startPolling, publishCommands, resolveStartOffset, flushOffset };
