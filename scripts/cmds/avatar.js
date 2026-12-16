const axios = require("axios");
const { findUserId } = require("../../utils.js");

module.exports = {
	config: {
		name: "avatar",
		aliases: ["getavatar", "useravatar", "viewavatar"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "image",
	},


	onStart: async function ({ message, event, args, usersData, api, getLang }) {
		let targetID = String(event.senderID);
		if (event.messageReply?.senderID) targetID = String(event.messageReply.senderID);
		else if (Object.keys(event.mentions || {}).length) targetID = String(Object.keys(event.mentions)[0]);
		else {
			const found = await findUserId({ args, event, usersData });
			if (found) targetID = found;
		}
		const user = await usersData.get(targetID).catch(() => null);
		if (!user && !/^\d+$/.test(targetID)) return message.reply(getLang("notFound"));
		let url = "";
		try {
			url = await api.getUserAvatarUrl(targetID);
		}
		catch { }
		if (!url) return message.reply(getLang("noPhoto"));

		// Download the file ourselves and upload the bytes: Telegram often
		// refuses to fetch api.telegram.org file URLs ("failed to get HTTP
		// URL content"), especially with the token in the path.
		try {
			const response = await axios.get(url, { responseType: "arraybuffer", timeout: 10000 });
			const buffer = Buffer.from(response.data);
			if (!buffer.length) return message.reply(getLang("noPhoto"));
			return await message.reply({
				body: getLang("caption", user?.name || targetID),
				attachment: [{ type: "photo", buffer, filename: "avatar.jpg" }]
			});
		}
		catch {
			return message.reply(getLang("noPhoto"));
		}
	}
};
