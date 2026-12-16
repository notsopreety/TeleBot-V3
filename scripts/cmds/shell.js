const { exec } = require("child_process");
const { promisify } = require("util");
const execAsync = promisify(exec);

module.exports = {
	config: {
		name: "shell",
		aliases: ["cmd", "exec", "sh"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 2,
		category: "owner",
	},

	onStart: async function ({ message, args, removeCommandNameFromBody }) {
		const command = removeCommandNameFromBody() || args.join(" ");
		if (!command) return message.SyntaxError();
		try {
			const { stdout, stderr } = await execAsync(command, { timeout: 30000, maxBuffer: 1024 * 1024 });
			const output = [stdout, stderr].filter(Boolean).join("\n").trim();
			return message.reply(output ? `\`\`\`\n${output.slice(0, 3800)}\n\`\`\`` : "No output.");
		}
		catch (error) {
			const output = [error.stdout, error.stderr].filter(Boolean).join("\n").trim() || error.message;
			return message.reply(`❌\n${output.slice(0, 3800)}`);
		}
	}
};
