module.exports = {
	config: {
		name: "emojimix",
		aliases: ["mixemoji", "emojicombine"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "image",
	},


	onStart: async function ({ args, message, getLang }) {
		const emojis = [...String(args.join(" ")).matchAll(/\p{Extended_Pictographic}/gu)].map(match => match[0]);
		if (emojis.length < 2) return message.reply(getLang("missing"));
		const [first, second] = emojis;
		const url = `https://emojik.vercel.app/s/${encodeURIComponent(first)}_${encodeURIComponent(second)}.png`;
		try {
			return await message.reply({ attachment: [{ type: "photo", url }] });
		}
		catch {
			return message.reply(getLang("failed"));
		}
	}
};
