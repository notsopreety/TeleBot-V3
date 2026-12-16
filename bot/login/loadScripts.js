const fs = require("fs");
const path = require("path");
const builtinModules = require("module").builtinModules;
const log = require("../../logger/log.js");
const logColor = require("../../logger/logColor.js");
const loading = require("../../logger/loading.js");
const { createLine } = log;
const { colors } = log;
const { removeHomeDir } = require("../../utils.js");

const regExpCheckPackage = /require\(\s*["'`]([^"'`]+)["'`]\s*\)/g;

function collectFiles(dir) {
	const files = [];
	if (!fs.existsSync(dir)) return files;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) files.push(...collectFiles(full));
		else if (entry.isFile() && entry.name.endsWith(".js")) files.push(full);
	}
	return files.sort();
}

function isBuiltin(name) {
	return builtinModules.includes(name) || builtinModules.includes(name.replace(/^node:/, ""));
}

function packageName(requirePath) {
	if (requirePath.startsWith("@")) return requirePath.split("/").slice(0, 2).join("/");
	return requirePath.split("/")[0];
}

function findMissingPackages(filePath) {
	const content = fs.readFileSync(filePath, "utf8");
	const matches = [...content.matchAll(regExpCheckPackage)].map(match => match[1]);
	const missing = new Set();
	for (const requirePath of matches) {
		if (requirePath.startsWith(".") || requirePath.startsWith("/") || requirePath.startsWith("node:") || isBuiltin(requirePath)) continue;
		const name = packageName(requirePath);
		if (!fs.existsSync(path.join(__dirname, "..", "..", "node_modules", name))) missing.add(name);
	}
	return [...missing];
}

function clearHooks(commandName) {
	const TeleBot = global.TeleBot;
	TeleBot.onChat = TeleBot.onChat.filter(name => name !== commandName);
	TeleBot.onEvent = TeleBot.onEvent.filter(name => name !== commandName);
	TeleBot.onAnyEvent = TeleBot.onAnyEvent.filter(name => name !== commandName);
	TeleBot.onFirstChat = TeleBot.onFirstChat.filter(item => item.commandName !== commandName);
	TeleBot.onReply.forEach((value, key) => { if (value.commandName === commandName) TeleBot.onReply.delete(key); });
	TeleBot.onReaction.forEach((value, key) => { if (value.commandName === commandName) TeleBot.onReaction.delete(key); });
	TeleBot.onCallback.forEach((value, key) => { if (value.commandName === commandName) TeleBot.onCallback.delete(key); });
}

function registerModule(command, kind, filePath) {
	const TeleBot = global.TeleBot;
	const configCommands = TeleBot.configCommands || {};
	const setMap = kind == "cmds" ? "commands" : "eventCommands";
	const typeEnvCommand = kind == "cmds" ? "envCommands" : "envEvents";
	const configCommand = command.config;
	const commandName = String(configCommand.name).toLowerCase();

	if (!configCommand) throw new Error("config undefined");
	if (!configCommand.category) throw new Error("category undefined");
	if (!commandName) throw new Error("name undefined");
	if (typeof command.onStart != "function") throw new Error("onStart must be a function");
	if (TeleBot[setMap].has(commandName)) {
		const existing = TeleBot[setMap].get(commandName);
		throw new Error(`"${commandName}" already exists with file "${removeHomeDir(existing.location || "")}"`);
	}

	const validAliases = [];
	if (configCommand.aliases != null) {
		if (!Array.isArray(configCommand.aliases)) throw new Error("config.aliases must be an array");
		for (const alias of configCommand.aliases) {
			const normalized = String(alias).toLowerCase();
			if (configCommand.aliases.filter(item => String(item).toLowerCase() == normalized).length > 1)
				throw new Error(`alias "${normalized}" duplicated`);
			if (TeleBot.aliases.has(normalized))
				throw new Error(`alias "${normalized}" already exists in "${TeleBot.aliases.get(normalized)}"`);
			validAliases.push(normalized);
		}
		for (const alias of validAliases) TeleBot.aliases.set(alias, commandName);
	}

	if (configCommand.envGlobal) {
		if (typeof configCommand.envGlobal != "object" || Array.isArray(configCommand.envGlobal))
			throw new Error("envGlobal must be an object");
		if (!configCommands.envGlobal || typeof configCommands.envGlobal != "object") configCommands.envGlobal = {};
		for (const [key, value] of Object.entries(configCommand.envGlobal)) {
			if (configCommands.envGlobal[key] === undefined) configCommands.envGlobal[key] = value;
		}
	}

	if (configCommand.envConfig) {
		if (typeof configCommand.envConfig != "object" || Array.isArray(configCommand.envConfig))
			throw new Error("envConfig must be an object");
		if (!configCommands[typeEnvCommand]) configCommands[typeEnvCommand] = {};
		if (!configCommands[typeEnvCommand][commandName]) configCommands[typeEnvCommand][commandName] = {};
		for (const [key, value] of Object.entries(configCommand.envConfig)) {
			if (configCommands[typeEnvCommand][commandName][key] === undefined)
				configCommands[typeEnvCommand][commandName][key] = value;
		}
	}

	command.location = filePath;
	TeleBot[setMap].set(commandName.toLowerCase(), command);
	if (kind == "cmds") {
		if (command.onChat) TeleBot.onChat.push(commandName);
		if (command.onFirstChat) TeleBot.onFirstChat.push({ commandName, threadIDsChattedFirstTime: [] });
		if (command.onEvent) TeleBot.onEvent.push(commandName);
		if (command.onAnyEvent) TeleBot.onAnyEvent.push(commandName);
	}
	return { commandName, validAliases };
}

module.exports = async function loadScripts(context = {}) {
	const TeleBot = global.TeleBot;
	const { configCommands } = TeleBot;
	const {
		api,
		usersData,
		threadsData,
		globalData,
		dashBoardData
	} = context;

	// Global aliases set through the /setalias command.
	try {
		const aliasesData = await globalData?.get("setalias", "data", []);
		if (Array.isArray(aliasesData)) {
			for (const data of aliasesData) {
				for (const alias of data.aliases || []) {
					const normalized = String(alias).toLowerCase();
					if (!TeleBot.aliases.has(normalized)) TeleBot.aliases.set(normalized, String(data.commandName).toLowerCase());
				}
			}
		}
	}
	catch { }

	const folders = ["cmds", "events"];
	const summary = { loaded: 0, errors: [] };

	for (const folder of folders) {
		const dir = path.join(__dirname, "..", "..", "scripts", folder);
		const unloadList = (folder == "cmds" ? configCommands.commandUnload : configCommands.commandEventUnload) || [];
		const files = collectFiles(dir).filter(file => {
			const name = path.basename(file);
			if (name.endsWith(".eg.js")) return false;
			if (process.env.NODE_ENV != "development" && /dev\.js$/.test(name)) return false;
			if (unloadList.includes(name)) return false;
			return true;
		});

		logColor("#f5ab00", createLine(folder == "cmds" ? "LOAD COMMANDS" : "LOAD COMMANDS EVENT"));
		log.info(folder == "cmds" ? "LOAD COMMANDS" : "LOAD EVENTS", `${files.length} file(s)`);
		const spinner = loading.createLoadSpinner(folder == "cmds" ? "Loading commands" : "Loading event commands");
		spinner.set(`0/${files.length}`);
		for (const [fileIndex, file] of files.entries()) {
			spinner.set(`${fileIndex}/${files.length} ${path.basename(file)}`);
			try {
				const missing = findMissingPackages(file);
				if (missing.length) {
					throw new Error(`Missing package(s): ${missing.join(", ")}. Run: npm install ${missing.join(" ")}`);
				}
				global.temp.contentScripts[folder][path.basename(file)] = fs.readFileSync(file, "utf8");
				delete require.cache[require.resolve(file)];
				const command = require(file);
				if (typeof command.onLoad == "function") {
					await command.onLoad({ api, usersData, threadsData, globalData, dashBoardData });
				}
				const { commandName, validAliases } = registerModule(command, folder, file);
				TeleBot[folder == "cmds" ? "commandFilesPath" : "eventCommandsFilesPath"].push({
					filePath: file,
					commandName: [commandName, ...validAliases]
				});
				spinner.clearLine();
				log.success("LOAD", `✔ ${commandName} (${path.basename(file)})${validAliases.length ? ` aliases: ${validAliases.join(", ")}` : ""}`);
				summary.loaded++;
			}
			catch (error) {
				const item = { folder, file, error };
				summary.errors.push(item);
				spinner.clearLine();
				log.err("LOAD", `${path.basename(file)} failed`, error);
			}
		}
		spinner.stop();
	}

	if (summary.errors.length) {
		console.log(`${colors.red(summary.errors.length)} script(s) failed to load, see errors above.`);
	}
	return summary;
};

module.exports.registerModule = registerModule;
module.exports.clearHooks = clearHooks;
module.exports.collectFiles = collectFiles;
