const { InputFile } = require("node-telegram-bot-api");
const { sendToChat, augment } = require("./telegram.js");
const { getMentionName, clone } = require("../utils.js");

function callbackInfo(sent) {
	if (!sent) return null;
	return {
		messageID: sent.message_id,
		threadID: sent.chat?.id,
		message_id: sent.message_id,
		chat: sent.chat
	};
}

async function withCallback(promise, callback, chatId) {
	try {
		const result = await promise;
		if (typeof callback == "function") {
			const info = result ? callbackInfo(result) : { threadID: chatId };
			callback(null, info);
		}
		return result;
	}
	catch (error) {
		if (typeof callback == "function") callback(error);
		throw error;
	}
}

function parseSendArgs(textOrForm, chatId, third, fourth) {
	let form = textOrForm;
	let options = {};
	let callback = null;
	if (typeof third == "function") callback = third;
	else if (third && typeof third == "object") options = { ...third };
	else if (third != null) options.reply_to_message_id = third;
	if (typeof fourth == "function") callback = fourth;
	else if (fourth && typeof fourth == "object") options = { ...options, ...fourth };
	return { form, options, callback };
}

function normalizeUserInfo(user = {}) {
	const id = String(user.id ?? user.userID ?? "");
	const firstName = user.firstName || user.first_name || "";
	const lastName = user.lastName || user.last_name || "";
	return {
		id: user.id ?? (id ? Number(id) : undefined),
		userID: id,
		name: user.name || [firstName, lastName].filter(Boolean).join(" ") || user.username || id,
		firstName,
		lastName,
		username: user.username || "",
		isBot: Boolean(user.isBot ?? user.is_bot),
		languageCode: user.languageCode || user.language_code || "",
		gender: user.gender ?? (user.isBot ? 2 : 0),
		vanity: user.vanity || user.username || "",
		thumbSrc: user.thumbSrc || "",
		profileUrl: user.username ? `https://t.me/${user.username}` : ""
	};
}

function createApi(bot) {
	const raw = bot.api;

	const api = {
		raw,
		bot,

		getCurrentUserID() {
			return global.TeleBot?.botID ? String(global.TeleBot.botID) : null;
		},

		sendMessage(textOrForm, chatId, third, fourth) {
			const { form, options, callback } = parseSendArgs(textOrForm, chatId, third, fourth);
			return withCallback(sendToChat(bot, chatId, form, options), callback, chatId);
		},

		async getUserInfo(userID) {
			const id = String(userID);
			const cache = global.TeleBot?.userCache?.get(id);
			if (cache) return { [id]: normalizeUserInfo(cache) };
			const dbUser = global.db?.allUserData?.find(item => String(item.userID) === id);
			try {
				const chat = await raw.getChat({ chat_id: Number(userID) });
				const userInfo = normalizeUserInfo({
					...chat,
					name: [chat.first_name, chat.last_name].filter(Boolean).join(" ") || dbUser?.name
				});
				global.TeleBot?.userCache?.set(id, userInfo);
				return { [id]: userInfo };
			}
			catch {
				const fallback = normalizeUserInfo({
					id: Number(userID),
					name: dbUser?.name || `User ${userID}`,
					username: dbUser?.username || ""
				});
				return { [id]: fallback };
			}
		},

		async getThreadInfo(threadID) {
			const id = String(threadID);
			let chat = null;
			try {
				chat = await raw.getChat({ chat_id: Number(threadID) });
			}
			catch { }
			let admins = [];
			try {
				admins = await raw.getChatAdministrators({ chat_id: Number(threadID) });
			}
			catch { }
			let memberCount = null;
			try {
				memberCount = await raw.getChatMemberCount({ chat_id: Number(threadID) });
			}
			catch { }
			const stored = global.db?.allThreadData?.find(item => String(item.threadID) === id);
			const knownMembers = stored?.members || [];
			const userInfo = knownMembers.length
				? knownMembers.map(member => ({ id: Number(member.userID), name: member.name, gender: 0 }))
				: admins.map(admin => ({ id: admin.user.id, name: getMentionName(admin.user), gender: 0 }));
			const isGroup = chat ? ["group", "supergroup"].includes(chat.type) : Boolean(stored?.isGroup);
			return {
				threadID: id,
				threadName: chat?.title || [chat?.first_name, chat?.last_name].filter(Boolean).join(" ") || stored?.threadName || id,
				adminIDs: admins.map(admin => ({ id: admin.user.id, ...admin })),
				userInfo,
				participantIDs: knownMembers.map(member => String(member.userID)),
				memberCount: memberCount ?? stored?.memberCount ?? knownMembers.length,
				isGroup,
				threadType: isGroup ? 2 : 1,
				imageSrc: chat?.photo?.big_file_unique_id || stored?.imageSrc || null,
				nicknames: {},
				chat: clone(chat)
			};
		},

		async getThreadList() {
			return (global.db?.allThreadData || []).map(thread => ({
				threadID: thread.threadID,
				threadName: thread.threadName,
				isGroup: thread.isGroup
			}));
		},

		async removeUserFromGroup(userID, threadID, callback) {
			const promise = raw.banChatMember({ chat_id: Number(threadID), user_id: Number(userID) });
			return withCallback(promise, callback, threadID);
		},

		async banFromGroup(userID, threadID, callback) {
			return this.removeUserFromGroup(userID, threadID, callback);
		},

		async kickUser(userID, threadID, callback) {
			const promise = (async () => {
				await raw.banChatMember({ chat_id: Number(threadID), user_id: Number(userID), revoke_messages: false });
				await raw.unbanChatMember({ chat_id: Number(threadID), user_id: Number(userID), only_if_banned: true });
				return true;
			})();
			return withCallback(promise, callback, threadID);
		},

		async addUserToGroup(userID, threadID, callback) {
			// Telegram bots cannot force-add arbitrary users. Unban so the user can rejoin,
			// then the caller can share the invite link from createChatInviteLink.
			const promise = raw.unbanChatMember({ chat_id: Number(threadID), user_id: Number(userID) });
			return withCallback(promise, callback, threadID);
		},

		async createChatInviteLink(chatId, options = {}) {
			return raw.createChatInviteLink({ chat_id: Number(chatId), ...options });
		},

		async changeGroupName(name, threadID, callback) {
			const promise = raw.setChatTitle({ chat_id: Number(threadID), title: name });
			return withCallback(promise, callback, threadID);
		},

		async changeGroupImage(image, threadID, callback) {
			const promise = (async () => {
				const media = typeof image == "string" && !image.startsWith("http")
					? image
					: new InputFile(image, { filename: "photo.jpg" });
				return raw.setChatPhoto({ chat_id: Number(threadID), photo: media });
			})();
			return withCallback(promise, callback, threadID);
		},

		async unsendMessage(messageID, threadID, callback) {
			const promise = raw.deleteMessage({ chat_id: Number(threadID), message_id: Number(messageID) });
			return withCallback(promise, callback, threadID);
		},

		async setMessageReaction(emoji, messageID, threadID, callback) {
			const reaction = emoji ? [{ type: "emoji", emoji }] : [];
			const promise = raw.setMessageReaction({
				chat_id: Number(threadID),
				message_id: Number(messageID),
				reaction
			});
			return withCallback(promise, callback, threadID);
		},

		async getUserAvatarUrl(userID) {
			const photos = await raw.getUserProfilePhotos({ user_id: Number(userID), limit: 1 });
			const photo = photos?.photos?.[0]?.at(-1);
			if (!photo?.file_id) return "";
			return this.getFileLink(photo.file_id);
		},

		async getFileLink(fileId) {
			const token = global.TeleBot?.config?.telegramBotToken || "";
			const file = await raw.getFile({ file_id: fileId });
			if (!file?.file_path) return "";
			return `https://api.telegram.org/file/bot${token}/${file.file_path}`;
		},

		async leaveThread(threadID, callback) {
			const promise = raw.leaveChat({ chat_id: Number(threadID) });
			return withCallback(promise, callback, threadID);
		},

		async promoteChatMember(chatId, userId, privileges = {}, callback) {
			const promise = raw.promoteChatMember({ chat_id: Number(chatId), user_id: Number(userId), ...privileges });
			return withCallback(promise, callback, chatId);
		},

		async answerCallbackQuery(callbackQueryId, text, options = {}) {
			return raw.answerCallbackQuery({ callback_query_id: callbackQueryId, text, ...options });
		},

		async editMessageText(chatId, messageId, text, options = {}) {
			const sent = await raw.editMessageText({
				chat_id: Number(chatId),
				message_id: Number(messageId),
				text,
				...options
			});
			return augment(sent);
		}
	};

	return api;
}

module.exports = { createApi, callbackInfo, normalizeUserInfo };
