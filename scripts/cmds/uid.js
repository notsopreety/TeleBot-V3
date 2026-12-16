module.exports = {
	config: {
		name: "uid",
		aliases: ["userid", "getuid", "myuid"],
		version: "1.3",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "info",
	},


	onStart: async function ({ message, event, args, getLang }) {
		if (event.messageReply?.senderID)
			return message.reply(`\`${event.messageReply.senderID}\``);
		if (!args[0])
			return message.reply(`\`${event.senderID}\``);

		let text = "";
		for (const id of Object.keys(event.mentions || {})) {
			text += `${String(event.mentions[id]).replace(/^@/, "")}: \`${id}\`\n`;
		}
		if (text) return message.reply(text.trim());
		if (/^\d+$/.test(String(args[0])))
			return message.reply(`${args[0]}: \`${args[0]}\``);
		return message.reply(getLang("syntaxError"));
	}
};
