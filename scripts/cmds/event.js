const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { registerModule, clearHooks, collectFiles } = require("../../bot/login/loadScripts.js");
const { inlineKeyboard, randomString } = require("../../utils.js");

const EVENTS_DIR = path.join(__dirname, "..", "events");

function sanitizeFileName(raw, allowNoExtension = false) {
	const name = String(raw || "").trim().replace(/\\/g, "/").split("/").pop();
	if (!name) return null;
	const fileName = allowNoExtension && !/\.js$/i.test(name) ? `${name}.js` : name;
	if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.js$/i.test(fileName)) return null;
	return fileName;
}

function removeRegisteredEvent(TeleBot, name) {
	const command = TeleBot.eventCommands.get(name);
	if (!command) return false;
	clearHooks(name);
	const configName = String(command.config?.name || "").toLowerCase();
	if (configName && configName !== name) clearHooks(configName);
	TeleBot.eventCommands.delete(name);
	for (const [alias, target] of [...TeleBot.aliases.entries()])
		if (String(target).toLowerCase() === name) TeleBot.aliases.delete(alias);
	if (Array.isArray(TeleBot.eventCommandsFilesPath))
		TeleBot.eventCommandsFilesPath = TeleBot.eventCommandsFilesPath.filter(entry =>
			entry.filePath !== command.location &&
			!(entry.commandName || []).some(item => String(item).toLowerCase() === name));
	if (command.location) {
		try { delete require.cache[require.resolve(command.location)]; } catch { }
	}
	return true;
}

function removeEventByFile(TeleBot, filePath) {
	for (const [name, command] of [...TeleBot.eventCommands.entries()])
		if (command.location === filePath) removeRegisteredEvent(TeleBot, name);
	try { delete require.cache[require.resolve(filePath)]; } catch { }
}

async function loadEventFile(filePath, ctx) {
	const TeleBot = global.TeleBot;
	const fileName = path.basename(filePath);
	try {
		removeEventByFile(TeleBot, filePath);
		try {
			if (global.temp?.contentScripts?.events)
				global.temp.contentScripts.events[fileName] = fs.readFileSync(filePath, "utf8");
		} catch { }
		const command = require(filePath);
		if (typeof command.onLoad == "function") await command.onLoad(ctx);
		const { commandName, validAliases } = registerModule(command, "events", filePath);
		if (Array.isArray(TeleBot.eventCommandsFilesPath))
			TeleBot.eventCommandsFilesPath.push({ filePath, commandName: [commandName, ...validAliases] });
		return { status: "success", name: commandName };
	}
	catch (error) {
		return { status: "error", name: fileName, error };
	}
}

async function installEventFile(fileName, rawCode, ctx) {
	fs.mkdirSync(EVENTS_DIR, { recursive: true });
	const filePath = path.join(EVENTS_DIR, fileName);
	fs.writeFileSync(filePath, rawCode, "utf8");
	return loadEventFile(filePath, ctx);
}

function normalizeDownloadUrl(url) {
	return String(url).trim()
		.replace(/^https:\/\/github\.com\/(.+?)\/blob\/(.+)$/, "https://raw.githubusercontent.com/$1/$2")
		.replace(/^https:\/\/pastebin\.com\/(?!raw\/)(.+?)\/?$/, "https://pastebin.com/raw/$1");
}

function stripCodeFence(code) {
	const trimmed = String(code || "").trim();
	if (!trimmed.startsWith("```")) return trimmed;
	return trimmed.replace(/^```[A-Za-z0-9]*\s*\n?/, "").replace(/```\s*$/, "").trim();
}

module.exports = {
	config: {
		name: "event",
		aliases: ["events", "evt"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ args, message, event, api, usersData, threadsData, globalData, dashBoardData, commandName, getLang, removeCommandNameFromBody }) {
		const TeleBot = global.TeleBot;
		const ctx = { api, usersData, threadsData, globalData, dashBoardData };
		const sub = String(args[0] || "").toLowerCase();

		if (sub == "load") {
			if (!args[1]) return message.reply(getLang("missingFileName"));
			const fileName = sanitizeFileName(args[1], true);
			if (!fileName) return message.reply(getLang("invalidFileName"));
			const filePath = path.join(EVENTS_DIR, fileName);
			if (!fs.existsSync(filePath)) return message.reply(getLang("missingFile", fileName));
			const info = await loadEventFile(filePath, ctx);
			return info.status == "success"
				? message.reply(getLang("loaded", info.name))
				: message.reply(getLang("loadedError", info.name, info.error?.name || "Error", info.error?.message || String(info.error)));
		}

		if (sub == "loadall") {
			const unloadList = TeleBot.configCommands?.commandEventUnload || [];
			const files = collectFiles(EVENTS_DIR).filter(file => {
				const name = path.basename(file);
				if (name.endsWith(".eg.js")) return false;
				if (process.env.NODE_ENV != "development" && /dev\.js$/.test(name)) return false;
				return !unloadList.includes(name);
			});
			const success = [];
			const failed = [];
			for (const file of files) {
				const info = await loadEventFile(file, ctx);
				if (info.status == "success") success.push(path.basename(file));
				else failed.push(`${path.basename(file)} => ${info.error?.name || "Error"}: ${info.error?.message || String(info.error)}`);
			}
			let text = "";
			if (success.length) text += getLang("loadedSuccess", success.length) + "\n";
			if (failed.length) text += (text ? "\n" : "") + getLang("loadedFail", failed.length, `❗ ${failed.join("\n❗ ")}`);
			return message.reply(text.trim() || getLang("loadedSuccess", 0));
		}

		if (sub == "unload") {
			if (!args[1]) return message.reply(getLang("missingCommandNameUnload"));
			const requested = String(args[1]).toLowerCase();
			const name = TeleBot.eventCommands.has(requested) ? requested : String(TeleBot.aliases.get(requested) || requested).toLowerCase();
			if (!removeRegisteredEvent(TeleBot, name)) return message.reply(getLang("notLoaded", requested));
			return message.reply(getLang("unloaded", name));
		}

		if (sub == "list") {
			const entries = [...TeleBot.eventCommands.entries()];
			if (!entries.length) return message.reply(getLang("emptyList"));
			const text = entries.map(([name, command]) => `- ${name} (\`${command.location ? path.basename(command.location) : "unknown file"}\`)`).join("\n");
			const files = entries
				.filter(([, command]) => command.location)
				.map(([name, command]) => ({ name, filePath: command.location }));
			if (!files.length) return message.reply(getLang("list", entries.length, text));
			const token = randomString(8);
			const sent = await message.reply(getLang("list", entries.length, text), {
				reply_markup: inlineKeyboard(files.map((file, index) => [{
					text: getLang("btnReloadEvent", file.name),
					callback_data: `event:${token}:reload:${index}`
				}]))
			});
			if (sent?.message_id) {
				for (let index = 0; index < files.length; index++)
					global.TeleBot.onCallback.set(`event:${token}:reload:${index}`, {
						commandName,
						author: event.senderID,
						token,
						action: "reload",
						index,
						files
					});
			}
			return sent;
		}

		if (sub == "install") {
			let fileNameRaw;
			let rawCode;
			const urlArg = args.slice(1).find(arg => /^https?:\/\//i.test(String(arg)));

			if (urlArg) {
				fileNameRaw = args.slice(1).find(arg => arg !== urlArg && /\.js$/i.test(String(arg))) || args.slice(1).find(arg => arg !== urlArg);
				if (!fileNameRaw) return message.reply(getLang("missingUrlCodeOrFileName"));
				try {
					const response = await axios.get(normalizeDownloadUrl(urlArg), {
						responseType: "text",
						transformResponse: [data => data],
						timeout: 20000,
						maxContentLength: 5 * 1024 * 1024
					});
					rawCode = typeof response.data == "string" ? response.data : String(response.data || "");
				}
				catch (error) {
					return message.reply(getLang("installedError", fileNameRaw, error.name || "Error", error.message || String(error)));
				}
			}
			else if (event.messageReply?.body) {
				rawCode = event.messageReply.body;
				fileNameRaw = args.slice(1).find(arg => /\.js$/i.test(String(arg))) || args[1];
				if (!fileNameRaw) return message.reply(getLang("missingFileNameInstall"));
			}
			else if (args[1]) {
				const body = removeCommandNameFromBody().replace(/^install\b\s*/i, "");
				if (args.length >= 3 && /\.js$/i.test(String(args[args.length - 1]))) {
					fileNameRaw = args[args.length - 1];
					rawCode = body.slice(0, body.lastIndexOf(fileNameRaw)).trim();
				}
				else {
					fileNameRaw = args[1];
					const at = body.indexOf(fileNameRaw);
					rawCode = at >= 0 ? body.slice(at + fileNameRaw.length).trim() : "";
				}
			}
			else
				return message.reply(getLang("missingUrlCodeOrFileName"));

			if (!/\.js$/i.test(String(fileNameRaw || ""))) return message.reply(getLang("missingFileNameInstall"));
			const fileName = sanitizeFileName(fileNameRaw);
			if (!fileName) return message.reply(getLang("invalidFileName"));
			rawCode = stripCodeFence(rawCode);
			if (!rawCode) return message.reply(getLang("invalidUrlOrCode"));

			const filePath = path.join(EVENTS_DIR, fileName);
			if (fs.existsSync(filePath)) {
				const token = randomString(8);
				const sent = await message.reply(getLang("alreadExist", fileName), {
					reply_markup: inlineKeyboard([[
						{ text: "✅ Yes", callback_data: `event:${token}:yes` },
						{ text: "❌ No", callback_data: `event:${token}:no` }
					]])
				});
				if (sent?.message_id) {
					for (const choice of ["yes", "no"]) {
						global.TeleBot.onCallback.set(`event:${token}:${choice}`, {
							commandName,
							author: event.senderID,
							token,
							choice,
							fileName,
							rawCode
						});
					}
				}
				return sent;
			}

			try {
				const info = await installEventFile(fileName, rawCode, ctx);
				return info.status == "success"
					? message.reply(getLang("installed", info.name, `scripts/events/${fileName}`))
					: message.reply(getLang("installedError", info.name, info.error?.name || "Error", info.error?.message || String(info.error)));
			}
			catch (error) {
				return message.reply(getLang("installedError", fileName, error.name || "Error", error.message || String(error)));
			}
		}

		return message.SyntaxError();
	},

	onCallback: async function ({ Callback, event, api, usersData, threadsData, globalData, dashBoardData, getLang }) {
		if (String(event.senderID) !== String(Callback.author)) return;
		const ctx = { api, usersData, threadsData, globalData, dashBoardData };
		if (Callback.action == "reload") {
			for (let index = 0; index < (Callback.files || []).length; index++)
				global.TeleBot.onCallback.delete(`event:${Callback.token}:reload:${index}`);
			const file = Callback.files?.[Callback.index];
			if (!file) return;
			const info = await loadEventFile(file.filePath, ctx);
			const text = info.status == "success"
				? getLang("loaded", info.name)
				: getLang("loadedError", info.name, info.error?.name || "Error", info.error?.message || String(info.error));
			await api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`event:${Callback.token}:${choice}`);
		if (Callback.choice !== "yes") {
			await api.editMessageText(event.threadID, event.messageID, `⌛ ${getLang("cancelled")}`, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
			return;
		}
		let text;
		try {
			const info = await installEventFile(Callback.fileName, Callback.rawCode, ctx);
			text = info.status == "success"
				? getLang("installed", info.name, `scripts/events/${Callback.fileName}`)
				: getLang("installedError", info.name, info.error?.name || "Error", info.error?.message || String(info.error));
		}
		catch (error) {
			text = getLang("installedError", Callback.fileName, error.name || "Error", error.message || String(error));
		}
		await api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
