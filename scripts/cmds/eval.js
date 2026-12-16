const util = require("util");

module.exports = {
	config: {
		name: "eval",
		aliases: ["ev", "evaluate"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 2,
		category: "owner",
	},

	onStart: async function ({ message, args, removeCommandNameFromBody, event, api, usersData, threadsData, getLang }) {
		const code = removeCommandNameFromBody() || args.join(" ");
		if (!code) return message.SyntaxError();
		try {
			const fn = new Function("api", "event", "message", "usersData", "threadsData", "global", "TeleBot", `"use strict"; return (async () => { return (${code}); })();`);
			const result = await fn(api, event, message, usersData, threadsData, global, global.TeleBot);
			const text = typeof result == "string" ? result : util.inspect(result, { depth: 4 });
			return message.reply(getLang("result", text.slice(0, 3800)));
		}
		catch (error) {
			return message.reply(`❌ ${error.stack || error.message}`);
		}
	}
};
