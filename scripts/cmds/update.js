const { exec } = require("child_process");
const { promisify } = require("util");
const fs = require("fs");
const path = require("path");
const execAsync = promisify(exec);

module.exports = {
	config: {
		name: "update",
		aliases: ["upd", "gitpull", "pull"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ message, getLang }) {
		const gitDir = path.join(__dirname, "..", "..", ".git");
		if (!fs.existsSync(gitDir)) return message.reply(getLang("notRepo"));
		await message.reply(getLang("updating"));
		try {
			const { stdout } = await execAsync("git pull", { cwd: path.join(__dirname, "..", ".."), timeout: 120000 });
			if (/Already up to date/i.test(stdout)) {
				await message.reply(getLang("noChanges"));
				return undefined;
			}
			await message.reply(getLang("updated"));
			setTimeout(() => process.exit(2), 800);
		}
		catch (error) {
			return message.reply(`❌ ${error.message}`);
		}
		return undefined;
	}
};
