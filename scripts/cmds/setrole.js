const { inlineKeyboard, randomString } = require("../../utils.js");

function listText(setRole, getLang) {
	let text = getLang("editedCommand");
	for (const cmd of Object.keys(setRole)) text += `- ${cmd} => ${setRole[cmd]}\n`;
	return text.trim();
}

function clearCallbacks(token) {
	for (const key of [...global.TeleBot.onCallback.keys()])
		if (String(key).startsWith(`setrole:${token}:`)) global.TeleBot.onCallback.delete(key);
}

module.exports = {
	config: {
		name: "setrole",
		aliases: ["role", "cmdrole"],
		version: "1.4",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "config",
	},


	onStart: async function ({ message, event, args, role, threadsData, getLang, commandName: invokedName }) {
		const { commands, aliases } = global.TeleBot;
		const setRole = { ...(await threadsData.get(event.threadID, "data.setRole", {})) };
		const edited = Object.keys(setRole);

		if (!args[0]) {
			if (!edited.length)
				return message.reply(getLang("noEditedCommand"));
			const token = randomString(8);
			const sent = await message.reply(listText(setRole, getLang), {
				reply_markup: inlineKeyboard(edited.map(cmd => [{
					text: getLang("btnReset", cmd),
					callback_data: `setrole:${token}:${cmd}`
				}]))
			});
			if (sent?.message_id) {
				for (const cmd of edited)
					global.TeleBot.onCallback.set(`setrole:${token}:${cmd}`, {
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

		if (["view", "viewrole", "show"].includes(args[0])) {
			if (!edited.length)
				return message.reply(getLang("noEditedCommand"));
			return message.reply(listText(setRole, getLang));
		}

		if (role < 1) return message.reply(getLang("noPermission"));
		let commandName = String(args[0] || "").toLowerCase();
		const newRole = args[1];
		if (!commandName || (isNaN(newRole) && newRole !== "default"))
			return message.SyntaxError();

		const command = commands.get(commandName) || commands.get(aliases.get(commandName));
		if (!command)
			return message.reply(getLang("commandNotFound", commandName));
		commandName = command.config.name;
		const defaultRole = typeof command.config.role == "object" ? command.config.role?.onStart ?? 0 : command.config.role ?? 0;
		if (defaultRole > 1)
			return message.reply(getLang("noChangeRole", commandName));

		let isDefault = false;
		let value = defaultRole;
		if (newRole === "default" || Number(newRole) === defaultRole) {
			isDefault = true;
		}
		else {
			value = Number.parseInt(newRole, 10);
		}

		if (isDefault) delete setRole[commandName];
		else setRole[commandName] = value;
		await threadsData.set(event.threadID, setRole, "data.setRole");
		return message.reply(`✅ ${isDefault ? getLang("resetRole", commandName) : getLang("changedRole", commandName, value)}`);
	},

	onCallback: async function ({ Callback, event, api, threadsData, getLang }) {
		if (!Callback.token || !Callback.command) return;
		clearCallbacks(Callback.token);
		const setRole = { ...(await threadsData.get(event.threadID, "data.setRole", {})) };
		const commandName = Callback.command;
		delete setRole[commandName];
		await threadsData.set(event.threadID, setRole, "data.setRole");
		const remaining = Object.keys(setRole).length ? listText(setRole, getLang) : getLang("noEditedCommand");
		await api.editMessageText(
			Callback.threadID || event.threadID,
			Callback.messageID ?? event.messageID,
			`${getLang("resetRole", commandName)}\n\n${remaining}`,
			{ reply_markup: { inline_keyboard: [] } }
		).catch(() => { });
	}
};
