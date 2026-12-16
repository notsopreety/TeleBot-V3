const { InlineKeyboardBuilder } = require("../../utils.js");

module.exports = {
	config: {
		name: "start",
		aliases: ["menu", "home"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "info",
	},


	onStart: async function ({ message, event, prefix, getLang, usersData }) {
		const user = await usersData.get(event.senderID);
		const botName = global.TeleBot?.botInfo?.first_name || global.TeleBot?.config?.botName || "TeleBot";
		const text = getLang("welcome")
			.replace(/\{userName\}/g, user.name || event.userInfo?.name || "there")
			.replace(/\{botName\}/g, botName)
			.replace(/\{prefix\}/g, prefix);
		const keyboard = new InlineKeyboardBuilder()
			.text(getLang("btnCommands"), "help:page:1");
		const username = global.TeleBot?.botInfo?.username || global.TeleBot?.botUsername;
		if (username) keyboard.url(getLang("btnAddGroup"), `https://t.me/${username}?startgroup=true`);
		return message.reply(text, { reply_markup: keyboard.build() });
	}
};
