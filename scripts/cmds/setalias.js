const { inlineKeyboard, randomString } = require("../../utils.js");

function formatLines(entries) {
	return entries.map(([cmd, aliases]) => `- ${cmd}: ${(aliases || []).join(", ")}`).join("\n");
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`setalias:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "setalias",
		aliases: ["alias", "addalias"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "config",
	},


	onStart: async function ({ args, message, event, threadsData, globalData, role, getLang, commandName: invokedName }) {
		const TeleBot = global.TeleBot;
		const threadAliases = { ...(await threadsData.get(event.threadID, "data.aliases", {})) };

		if (!args[0]) {
			const entries = Object.entries(threadAliases);
			if (!entries.length) return message.reply(getLang("empty"));
			const token = randomString(8);
			const sent = await message.reply(getLang("list", formatLines(entries)), {
				reply_markup: inlineKeyboard(entries.map(([cmd]) => [{
					text: getLang("btnRemove", cmd),
					callback_data: `setalias:${token}:${cmd}`
				}]))
			});
			if (sent?.message_id) {
				for (const [cmd] of entries)
					global.TeleBot.onCallback.set(`setalias:${token}:${cmd}`, {
						commandName: invokedName,
						author: event.senderID,
						token,
						command: cmd,
						threadID: String(event.threadID),
						messageID: sent.message_id
					});
			}
			return sent;
		}

		if (args[0] == "list") {
			const entries = Object.entries(threadAliases);
			if (!entries.length) return message.reply(getLang("empty"));
			return message.reply(getLang("list", formatLines(entries)));
		}

		let isGlobal = false;
		let cursor = 0;
		if (args[0] == "global") {
			isGlobal = true;
			cursor = 1;
		}
		const commandName = String(args[cursor] || "").toLowerCase();
		const command = TeleBot.commands.get(commandName) || TeleBot.commands.get(TeleBot.aliases.get(commandName));
		if (!commandName || !command)
			return message.reply(getLang("commandNotFound", commandName || "?"));
		const realName = command.config.name;

		let rest = args.slice(cursor + 1);
		const isRemove = rest[0] == "-d" || rest[0] == "remove";
		if (isRemove) rest = rest.slice(1);
		const aliases = rest.map(item => String(item).toLowerCase()).filter(Boolean);
		if (!aliases.length) return message.SyntaxError();

		for (const alias of aliases) {
			if (TeleBot.commands.has(alias) || TeleBot.aliases.has(alias)) {
				if (!isRemove) return message.reply(getLang("aliasExists", alias));
			}
		}

		if (isGlobal) {
			if (role < 2) return message.reply(getLang("noPermission"));
			const globalAliases = await globalData.get("setalias", "data", []);
			let entry = globalAliases.find(item => item.commandName === realName);
			if (!entry) {
				entry = { commandName: realName, aliases: [] };
				globalAliases.push(entry);
			}
			if (isRemove) entry.aliases = entry.aliases.filter(alias => !aliases.includes(alias));
			else entry.aliases = [...new Set([...entry.aliases, ...aliases])];
			await globalData.set("setalias", globalAliases, "data");
			for (const alias of aliases) {
				if (isRemove) TeleBot.aliases.delete(alias);
				else TeleBot.aliases.set(alias, realName);
			}
			return message.reply(getLang(isRemove ? "removed" : "savedGlobal", realName, aliases.join(", ")));
		}

		const current = new Set(threadAliases[realName] || []);
		if (isRemove) aliases.forEach(alias => current.delete(alias));
		else aliases.forEach(alias => current.add(alias));
		if (current.size) threadAliases[realName] = [...current];
		else delete threadAliases[realName];
		await threadsData.set(event.threadID, threadAliases, "data.aliases");
		return message.reply(getLang(isRemove ? "removed" : "added", realName, aliases.join(", ")));
	},

	onCallback: async function ({ Callback, event, api, threadsData, getLang }) {
		if (!Callback.token || !Callback.command) return;
		clearCallbacks(Callback.token);
		const threadAliases = { ...(await threadsData.get(event.threadID, "data.aliases", {})) };
		const aliases = threadAliases[Callback.command] || [];
		delete threadAliases[Callback.command];
		await threadsData.set(event.threadID, threadAliases, "data.aliases");
		const entries = Object.entries(threadAliases);
		const remaining = entries.length ? getLang("list", formatLines(entries)) : getLang("empty");
		await api.editMessageText(
			Callback.threadID || event.threadID,
			Callback.messageID ?? event.messageID,
			`${getLang("removed", Callback.command, aliases.join(", "))}\n\n${remaining}`,
			{ reply_markup: { inline_keyboard: [] } }
		).catch(() => { });
	}
};
