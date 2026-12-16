const { sendToChat } = require("../telegram.js");
const { getText } = require("../../utils.js");

function withCallback(promise, callback) {
	if (typeof callback != "function") return promise;
	return promise.then(
		sent => {
			callback(null, {
				messageID: sent?.message_id,
				threadID: sent?.chat?.id,
				message_id: sent?.message_id,
				chat: sent?.chat
			});
			return sent;
		},
		error => {
			try {
				callback(error);
			}
			catch { }
			throw error;
		}
	);
}

function createMessage(bot, api, event) {
	const chatId = event.threadID;

	function send(form, optionsOrCallback) {
		let options = {};
		let callback = null;
		if (typeof optionsOrCallback == "function") callback = optionsOrCallback;
		else if (optionsOrCallback && typeof optionsOrCallback == "object") options = optionsOrCallback;
		return withCallback(sendToChat(bot, chatId, form, options), callback);
	}

	const message = {
		chatId,
		threadID: chatId,
		messageID: event.messageID,

		send(form, optionsOrCallback) {
			return send(form, optionsOrCallback);
		},

		reply(form, optionsOrCallback) {
			let options = {};
			let callback = null;
			if (typeof optionsOrCallback == "function") callback = optionsOrCallback;
			else if (optionsOrCallback && typeof optionsOrCallback == "object") options = optionsOrCallback;
			const merged = {
				reply_to_message_id: event.messageID,
				...options
			};
			return withCallback(sendToChat(bot, chatId, form, merged), callback);
		},

		async unsend(messageID) {
			const target = messageID ?? event.messageID;
			return api.raw.deleteMessage({ chat_id: chatId, message_id: Number(target) });
		},

		async edit(text, messageID) {
			const target = messageID ?? event.messageID;
			return api.editMessageText(chatId, target, text);
		},

		async react(emoji, messageID) {
			const target = messageID ?? event.messageID;
			return api.setMessageReaction(emoji, target, chatId);
		},

		async err(error) {
			const detail = error instanceof Error ? error.message : String(error);
			return message.reply(detail);
		},

		// Replaced per-command by the handler with command-specific text.
		async SyntaxError() {
			const prefix = global.TeleBot?.config?.prefix || "/";
			return message.reply(getText({ lang: global.TeleBot?.config?.language || "en", head: "handlerEvents" }, "commandSyntaxError", prefix, "command"));
		}
	};

	return message;
}

module.exports = createMessage;
