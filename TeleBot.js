/**
 * @author TeleBot-V3
 * Modular Telegram bot framework inspired by Goat-Bot-V2.
 * Command and event files live in scripts/cmds and scripts/events.
 */

const fs = require("fs");
const path = require("path");
const log = require("./logger/log.js");
const utils = require("./utils.js");

process.on("unhandledRejection", (error) => log.err("PROCESS", "Unhandled rejection", error));
process.on("uncaughtException", (error) => log.err("PROCESS", "Uncaught exception", error));

function resolveConfigFile(baseName) {
	const isDev = process.env.NODE_ENV === "development";
	const devFile = path.join(__dirname, `${baseName}.dev.json`);
	const prodFile = path.join(__dirname, `${baseName}.json`);
	if (isDev && fs.existsSync(devFile)) return devFile;
	if (isDev) log.warn("CONFIG", `No ${baseName}.dev.json found, using ${baseName}.json`);
	return prodFile;
}

const dirConfig = resolveConfigFile("config");
const dirConfigCommands = resolveConfigFile("configCommands");

function readJSONFile(file) {
	try {
		return JSON.parse(fs.readFileSync(file, "utf-8"));
	}
	catch (error) {
		log.error("CONFIG", `Invalid JSON file "${file.replace(__dirname, "")}":\n${String(error.message).split("\n").map(line => `  ${line}`).join("\n")}\nPlease fix it and restart the bot`);
		process.exit(1);
	}
}

const config = readJSONFile(dirConfig);
const configCommands = readJSONFile(dirConfigCommands);

if (Array.isArray(config.whiteListMode?.whiteListIds)) {
	config.whiteListMode.whiteListIds = config.whiteListMode.whiteListIds.map(String);
}
if (Array.isArray(config.whiteListModeThread?.whiteListThreadIds)) {
	config.whiteListModeThread.whiteListThreadIds = config.whiteListModeThread.whiteListThreadIds.map(String);
}
if (Array.isArray(config.adminBot)) config.adminBot = config.adminBot.map(String);

global.TeleBot = {
	startTime: Date.now() - process.uptime() * 1000,
	commands: new Map(),
	eventCommands: new Map(),
	commandFilesPath: [],
	eventCommandsFilesPath: [],
	aliases: new Map(),
	onFirstChat: [],
	onChat: [],
	onEvent: [],
	onAnyEvent: [],
	onReply: new Map(),
	onReaction: new Map(),
	onCallback: new Map(),
	config,
	configCommands,
	envCommands: configCommands.envCommands || {},
	envEvents: configCommands.envEvents || {},
	envGlobal: configCommands.envGlobal || {},
	bot: null,
	api: null,
	rawApi: null,
	botInfo: null,
	botID: null,
	botUsername: "",
	userCache: new Map(),
	__handlerAttached: false,
	__stopping: false
};
global.db = {
	allThreadData: [],
	allUserData: [],
	allDashBoardData: [],
	allGlobalData: [],
	receivedTheFirstMessage: {},
	database: null,
	usersData: null,
	threadsData: null,
	globalData: null,
	dashBoardData: null
};

global.client = {
	dirConfig,
	dirConfigCommands,
	countDown: {},
	cache: {},
	database: {
		creatingThreadData: [],
		creatingUserData: [],
		creatingDashBoardData: [],
		creatingGlobalData: []
	},
	commandBanned: configCommands.commandBanned || {}
};

global.temp = {
	createThreadDataError: [],
	createUserDataError: [],
	filesOfGoogleDrive: { arraybuffer: {}, stream: {}, fileNames: {} },
	contentScripts: { cmds: {}, events: {} }
};

global.utils = utils;
utils.loadLangFile(config.language || "en");

function watchAndReloadConfig(file, prop, label) {
	let lastModified = 0;
	try {
		lastModified = fs.statSync(file).mtimeMs;
	}
	catch { }
	let timer = null;
	fs.watch(file, (eventType) => {
		if (eventType !== "change") return;
		clearTimeout(timer);
		timer = setTimeout(() => {
			try {
				const current = fs.statSync(file).mtimeMs;
				if (current === lastModified) return;
				lastModified = current;
				const next = JSON.parse(fs.readFileSync(file, "utf-8"));
				global.TeleBot[prop] = next;
				if (prop === "configCommands") {
					global.TeleBot.envCommands = next.envCommands || {};
					global.TeleBot.envEvents = next.envEvents || {};
					global.TeleBot.envGlobal = next.envGlobal || {};
					global.client.commandBanned = next.commandBanned || {};
				}
				if (prop === "config" && Array.isArray(next.adminBot))
					next.adminBot = next.adminBot.map(String);
				log.success(label, `Reloaded ${file.replace(process.cwd(), ".")}`);
			}
			catch (error) {
				log.warn(label, `Can't reload ${file.replace(process.cwd(), ".")}`, error);
			}
		}, 200);
	});
}

watchAndReloadConfig(dirConfigCommands, "configCommands", "CONFIG COMMANDS");
watchAndReloadConfig(dirConfig, "config", "CONFIG");

// Auto restart (exit code 2 is handled by index.js)
if (config.autoRestart?.time != null && config.autoRestart.time !== false && config.autoRestart.time !== 0) {
	const time = config.autoRestart.time;
	if (!isNaN(time) && time > 0) {
		log.info("AUTO RESTART", utils.getText("TeleBot", "autoRestart1", utils.convertTime(time)));
		setTimeout(() => {
			log.info("AUTO RESTART", "Restarting...");
			process.exit(2);
		}, time);
	}
	else if (typeof time == "string") {
		try {
			const cron = require("node-cron");
			if (cron.validate(time)) {
				log.info("AUTO RESTART", utils.getText("TeleBot", "autoRestart2", time));
				cron.schedule(time, () => {
					log.info("AUTO RESTART", "Restarting...");
					process.exit(2);
				});
			}
		}
		catch { }
	}
}

const loadData = require("./bot/login/loadData.js");
const loadScripts = require("./bot/login/loadScripts.js");
const { ensureBot, initBot, startPolling } = require("./bot/login/login.js");
const createHandler = require("./bot/handler/handlerEvents.js");

async function reloadOneScript(filePath) {
	const normalized = path.normalize(filePath);
	const isCmd = normalized.includes(`${path.sep}scripts${path.sep}cmds${path.sep}`);
	const isEvent = normalized.includes(`${path.sep}scripts${path.sep}events${path.sep}`);
	if (!isCmd && !isEvent) return;
	const TeleBot = global.TeleBot;
	const map = isCmd ? TeleBot.commands : TeleBot.eventCommands;
	const registry = isCmd ? TeleBot.commandFilesPath : TeleBot.eventCommandsFilesPath;
	let oldName = null;
	for (const [name, mod] of map.entries()) {
		if (mod.location && path.normalize(mod.location) === normalized) {
			oldName = name;
			break;
		}
	}
	if (oldName) {
		map.delete(oldName);
		loadScripts.clearHooks(oldName);
		for (const [alias, target] of [...TeleBot.aliases.entries()]) {
			if (target === oldName) TeleBot.aliases.delete(alias);
		}
		for (let index = registry.length - 1; index >= 0; index--) {
			if (path.normalize(registry[index].filePath) === normalized) registry.splice(index, 1);
		}
	}
	try {
		delete require.cache[require.resolve(normalized)];
		const command = require(normalized);
		if (typeof command.onLoad == "function") {
			await command.onLoad({
				api: TeleBot.api,
				usersData: global.db.usersData,
				threadsData: global.db.threadsData,
				globalData: global.db.globalData,
				dashBoardData: global.db.dashBoardData
			});
		}
		const { commandName, validAliases } = loadScripts.registerModule(command, isCmd ? "cmds" : "events", normalized);
		registry.push({ filePath: normalized, commandName: [commandName, ...validAliases] });
		log.success("RELOAD", `Reloaded ${path.basename(normalized)}`);
	}
	catch (error) {
		log.err("RELOAD", `Can't reload ${path.basename(normalized)}`, error);
	}
}

function watchScripts() {
	if (!config.autoLoadScripts?.enable) return;
	const ignoreCmds = String(config.autoLoadScripts.ignoreCmds || "").split(/[\s,]+/).filter(Boolean);
	const ignoreEvents = String(config.autoLoadScripts.ignoreEvents || "").split(/[\s,]+/).filter(Boolean);
	const timers = new Map();
	for (const folder of ["cmds", "events"]) {
		const dir = path.join(__dirname, "scripts", folder);
		if (!fs.existsSync(dir)) continue;
		fs.watch(dir, { recursive: true }, (eventType, filename) => {
			if (!filename || !filename.endsWith(".js")) return;
			const base = path.basename(String(filename));
			if (folder == "cmds" && ignoreCmds.includes(base)) return;
			if (folder == "events" && ignoreEvents.includes(base)) return;
			const full = path.join(dir, String(filename));
			clearTimeout(timers.get(full));
			timers.set(full, setTimeout(() => reloadOneScript(full), 250));
		});
	}
	log.success("AUTO RELOAD", "Watching scripts for changes");
}

function printBanner() {
	let gradient = null;
	try {
		const gradientModule = require("gradient-string");
		gradient = typeof gradientModule == "function" ? gradientModule : gradientModule.default;
	}
	catch { }
	const paint = (stops, text) => gradient ? gradient(...stops)(text) : text;
	const maxWidth = process.stdout.columns || 80;

	function centerText(text, visibleLength) {
		const pad = Math.max(0, Math.floor((maxWidth - visibleLength) / 2));
		console.log(" ".repeat(pad) + text);
	}

	const titles = [
		[
			"████████╗███████╗██╗     ███████╗██████╗  ██████╗ ████████╗",
			"╚══██╔══╝██╔════╝██║     ██╔════╝██╔══██╗██╔═══██╗╚══██╔══╝",
			"   ██║   █████╗  ██║     █████╗  ██████╔╝██║   ██║   ██║   ",
			"   ██║   ██╔══╝  ██║     ██╔══╝  ██╔══██╗██║   ██║   ██║   ",
			"   ██║   ███████╗███████╗███████╗██████╔╝╚██████╔╝   ██║   ",
			"   ╚═╝   ╚══════╝╚══════╝╚══════╝╚═════╝  ╚═════╝    ╚═╝   "
		],
		["████████╗███████╗██╗     ███████╗██████╗  ██████╗ ████████╗"],
		["TELEBOT"],
		["TeleBot"]
	];
	const title = maxWidth > 58 ? titles[0] : maxWidth > 36 ? titles[1] : maxWidth > 26 ? titles[2] : titles[3];

	console.log(paint(["#f5af19", "#f12711"], utils.createLine(null, true)));
	console.log();
	for (const text of title) {
		const textColor = paint(["#FA8BFF", "#2BD2FF", "#2BFF88"], text);
		centerText(textColor, text.length);
	}

	let subTitle = `TeleBot-V3@${require("./package.json").version} - A modular Telegram bot using node-telegram-bot-api`;
	const subTitleArray = [];
	if (subTitle.length > maxWidth) {
		while (subTitle.length > maxWidth) {
			let lastSpace = subTitle.slice(0, maxWidth).lastIndexOf(' ');
			lastSpace = lastSpace == -1 ? maxWidth : lastSpace;
			subTitleArray.push(subTitle.slice(0, lastSpace).trim());
			subTitle = subTitle.slice(lastSpace).trim();
		}
		if (subTitle) subTitleArray.push(subTitle);
	}
	else {
		subTitleArray.push(subTitle);
	}
	const author = "Created by TeleBot-V3 Team";
	const srcUrl = "Bot API: https://github.com/yagop/node-telegram-bot-api";
	const fakeRelease = "TELEBOT-V3 - MODULAR TELEGRAM BOT";
	for (const text of subTitleArray)
		centerText(paint(["#9F98E8", "#AFF6CF"], text), text.length);
	centerText(paint(["#9F98E8", "#AFF6CF"], author), author.length);
	centerText(paint(["#9F98E8", "#AFF6CF"], srcUrl), srcUrl.length);
	centerText(paint(["#f5af19", "#f12711"], fakeRelease), fakeRelease.length);
	console.log();
}

async function main() {
	const startedAt = Date.now();
	printBanner();
	log.info("START", `${config.botName || "TeleBot"} starting...`);

	const { bot, api } = await initBot();
	const controller = await loadData(api);
	const { usersData, threadsData, globalData, dashBoardData } = controller;

	const summary = await loadScripts({ api, usersData, threadsData, globalData, dashBoardData });
	if (summary.errors.length) {
		log.warn("LOAD", `${summary.errors.length} script(s) failed to load`);
	}

	const handleUpdate = createHandler(bot, api, usersData, threadsData, globalData, dashBoardData);
	const { promise } = await startPolling(handleUpdate);

	try {
		const custom = require("./bot/custom.js");
		if (typeof custom == "function") {
			await custom({ api, usersData, threadsData, globalData, dashBoardData });
		}
		else if (custom && typeof custom.onLoad == "function") {
			await custom.onLoad({ api, usersData, threadsData, globalData, dashBoardData });
		}
	}
	catch (error) {
		log.err("CUSTOM", "bot/custom.js failed", error);
	}

	try {
		require("./bot/autoUptime.js");
	}
	catch (error) {
		log.err("UPTIME", "autoUptime failed", error);
	}

	let dashboardServer = null;
	if (config.dashBoard?.enable || config.serverUptime?.enable) {
		try {
			const { startDashboard } = require("./dashboard/server.js");
			dashboardServer = await startDashboard();
		}
		catch (error) {
			log.err("DASHBOARD", "Dashboard failed to start", error);
		}
	}

	watchScripts();
	log.success("START", `Ready in ${Date.now() - startedAt}ms (${global.TeleBot.commands.size} commands, ${global.TeleBot.eventCommands.size} event commands)`);

	const shutdown = async (signal) => {
		if (global.TeleBot.__stopping) return;
		global.TeleBot.__stopping = true;
		log.info("SHUTDOWN", `Received ${signal}, shutting down...`);
		try {
			bot.stop();
		}
		catch { }
		try {
			await global.TeleBot.__flushOffset?.();
		}
		catch { }
		try {
			await global.db.database?.close?.();
		}
		catch { }
		try {
			dashboardServer?.close?.();
		}
		catch { }
		process.exit(0);
	};
	process.on("SIGINT", () => shutdown("SIGINT"));
	process.on("SIGTERM", () => shutdown("SIGTERM"));

	await promise;
}

main().catch((error) => {
	log.err("START", "Fatal error", error);
	process.exit(1);
});
