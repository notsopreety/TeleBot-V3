const fs = require("fs");

module.exports = {
	config: {
		name: "loadconfig",
		aliases: ["loadcf", "reloadconfig"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ message, getLang }) {
		try {
			const config = JSON.parse(fs.readFileSync(global.client.dirConfig, "utf-8"));
			const configCommands = JSON.parse(fs.readFileSync(global.client.dirConfigCommands, "utf-8"));
			global.TeleBot.config = config;
			global.TeleBot.configCommands = configCommands;
			global.TeleBot.envCommands = configCommands.envCommands || {};
			global.TeleBot.envEvents = configCommands.envEvents || {};
			global.TeleBot.envGlobal = configCommands.envGlobal || {};
			global.client.commandBanned = configCommands.commandBanned || {};
			return message.reply(getLang("reloaded"));
		}
		catch (error) {
			return message.reply(`❌ ${error.message}`);
		}
	}
};
