module.exports = {
	config: {
		name: "setavt",
		aliases: ["changeavt", "setavatar"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ message, event, args, api, getLang }) {
		const { InputFile } = require("node-telegram-bot-api");
		const { getBufferFromURL } = require("../../utils.js");
		let buffer = null;
		let filename = "photo.jpg";
		const url = (args[0] || "").match(/^https?:\/\//) ? args[0] : null;
		const photoAttachment = (event.attachments || []).find(item => item.type == "photo")
			|| (event.messageReply?.attachments || []).find(item => item.type == "photo");
		try {
			if (url) {
				buffer = await getBufferFromURL(url);
			}
			else if (photoAttachment?.file_id) {
				const link = await api.getFileLink(photoAttachment.file_id);
				buffer = await getBufferFromURL(link);
			}
			else {
				return message.reply(getLang("missing"));
			}
		}
		catch {
			return message.reply(getLang("failed"));
		}
		try {
			await global.TeleBot.rawApi.setMyProfilePhoto({
				photo: { type: "static", photo: new InputFile(buffer, { filename }) }
			});
			return message.reply(getLang("done"));
		}
		catch {
			return message.reply(getLang("failed"));
		}
	}
};
