const axios = require("axios");

module.exports = {
	config: {
		name: "ss",
		aliases: ["screenshot"],
		version: "1.1",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "media"
	},

	onStart: async function ({ args, message, event, getLang }) {
		let url = args.join(" ").trim();
		if (!url) {
			const replyBody = String(event.messageReply?.body || "");
			url = replyBody.match(/https?:\/\/\S+/)?.[0] || "";
		}
		if (!url) return message.reply(getLang("missingUrl"));
		if (!/^https?:\/\//i.test(url)) url = "https://" + url;

		const progress = await message.reply(getLang("loading"));
		const shotUrl = `https://image.thum.io/get/width/1440/${url}`;
		try {
			const response = await axios.get(shotUrl, { responseType: "arraybuffer", timeout: 45000 });
			const buffer = Buffer.from(response.data);
			if (buffer.length < 1000) throw new Error("Empty screenshot");
			await message.reply({
				body: url,
				attachment: [{ type: "photo", buffer, filename: "screenshot.png" }]
			});
			if (progress?.message_id) {
				try { await message.unsend(progress.message_id); } catch { }
			}
			return undefined;
		}
		catch {
			if (progress?.message_id) {
				try {
					await message.edit(getLang("failed"), progress.message_id);
					return undefined;
				}
				catch { }
			}
			return message.reply(getLang("failed"));
		}
	}
};
