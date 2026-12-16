const fs = require("fs");
const path = require("path");
const axios = require("axios");
const createMessage = require("./createMessage.js");
const handlerCheckData = require("./handlerCheckData.js");

const nullAndUndefined = [undefined, null];

// Global ban cache (lazy: only fetched on first enabled update, then hourly).
const GBAN_REFRESH_MS = 60 * 60 * 1000;
const gbanFilePath = path.join(__dirname, "../../database/data/gban.json");
let gbanIds = new Set();
let gbanById = new Map();
let gbanLastRefresh = 0;
let gbanRefreshPromise = null;

function normalizeGbanList(data) {
	const list = Array.isArray(data) ? data
		: data && typeof data == "object" ? Object.entries(data).map(([id, entry]) => (entry && typeof entry == "object" ? { userId: id, ...entry } : { userId: id }))
			: null;
	if (!list) return null;
	const byId = new Map();
	for (const entry of list) {
		if (entry == null) continue;
		if (typeof entry == "string" || typeof entry == "number") {
			byId.set(String(entry), { reason: "", date: "" });
			continue;
		}
		const id = entry.userId ?? entry.userID ?? entry.id;
		if (id == null || String(id) == "") continue;
		byId.set(String(id), {
			reason: entry.reason ?? "",
			date: entry.banTime ?? entry.date ?? ""
		});
	}
	return byId;
}

async function refreshGban(config) {
	const gbanConfig = config?.gban || {};
	if (!gbanConfig.enable) return;
	if (gbanRefreshPromise) return gbanRefreshPromise;
	if (gbanLastRefresh && Date.now() - gbanLastRefresh < GBAN_REFRESH_MS) return;
	gbanLastRefresh = Date.now();
	gbanRefreshPromise = (async () => {
		const merged = new Map();
		let loaded = false;
		let firstError = null;
		if (gbanConfig.url) {
			try {
				const { data } = await axios.get(gbanConfig.url, { timeout: 10000 });
				const remote = normalizeGbanList(data);
				if (!remote) throw new Error("Global ban list is not an array");
				loaded = true;
				for (const [id, entry] of remote) merged.set(id, entry);
			}
			catch (error) { firstError ??= error; }
		}
		try {
			const raw = await fs.promises.readFile(gbanFilePath, "utf8");
			const local = normalizeGbanList(JSON.parse(raw));
			if (!local) throw new Error("Local global ban list is not an array");
			loaded = true;
			for (const [id, entry] of local) merged.set(id, entry);
		}
		catch (error) {
			if (error?.code != "ENOENT") firstError ??= error;
		}
		if (loaded) {
			gbanById = merged;
			gbanIds = new Set(merged.keys());
		}
		else if (firstError) {
			try { global.utils?.log?.err("GBAN", "Failed to refresh global ban list", firstError); }
			catch { }
		}
	})();
	try { await gbanRefreshPromise; }
	finally { gbanRefreshPromise = null; }
}

function getType(value) {
	return Object.prototype.toString.call(value).slice(8, -1);
}

function asTelegramUser(user = {}) {
	if (!user) return null;
	return {
		id: user.id,
		userID: String(user.id ?? ""),
		name: [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || String(user.id ?? ""),
		firstName: user.first_name || "",
		lastName: user.last_name || "",
		username: user.username || "",
		isBot: Boolean(user.is_bot),
		languageCode: user.language_code || "",
		gender: 0
	};
}

function sliceByEntity(text, entity) {
	return text.slice(entity.offset, entity.offset + entity.length);
}

function attachmentsFromMessage(message = {}) {
	const list = [];
	if (Array.isArray(message.photo) && message.photo.length) {
		const photo = message.photo[message.photo.length - 1];
		list.push({ type: "photo", file_id: photo.file_id, width: photo.width, height: photo.height, file_size: photo.file_size });
	}
	if (message.animation) list.push({ type: "animation", file_id: message.animation.file_id, file_name: message.animation.file_name || "", mime_type: message.animation.mime_type || "" });
	if (message.video) list.push({ type: "video", file_id: message.video.file_id, file_name: message.video.file_name || "", mime_type: message.video.mime_type || "", duration: message.video.duration });
	if (message.video_note) list.push({ type: "video_note", file_id: message.video_note.file_id, duration: message.video_note.duration });
	if (message.audio) list.push({ type: "audio", file_id: message.audio.file_id, file_name: message.audio.file_name || "", mime_type: message.audio.mime_type || "", duration: message.audio.duration });
	if (message.voice) list.push({ type: "voice", file_id: message.voice.file_id, mime_type: message.voice.mime_type || "", duration: message.voice.duration });
	if (message.document) list.push({ type: "document", file_id: message.document.file_id, file_name: message.document.file_name || "", mime_type: message.document.mime_type || "" });
	if (message.sticker) list.push({ type: "sticker", file_id: message.sticker.file_id, emoji: message.sticker.emoji || "" });
	if (message.contact) list.push({ type: "contact", phone_number: message.contact.phone_number, user_id: message.contact.user_id });
	if (message.location) list.push({ type: "location", latitude: message.location.latitude, longitude: message.location.longitude });
	if (message.poll) list.push({ type: "poll", id: message.poll.id, question: message.poll.question });
	return list;
}

function mentionsFromMessage(message = {}) {
	const text = message.text || message.caption || "";
	const mentions = {};
	const usernameMentions = {};
	const entities = message.entities || message.caption_entities || [];
	for (const entity of entities) {
		const value = sliceByEntity(text, entity);
		if (entity.type == "text_mention" && entity.user) {
			mentions[String(entity.user.id)] = value || asTelegramUser(entity.user).name;
		}
		else if (entity.type == "mention") {
			usernameMentions[value.replace(/^@/, "").toLowerCase()] = value;
			// Resolve an id now from the local user store when possible.
			const user = (global.db?.allUserData || []).find(item => item.username && item.username.toLowerCase() === value.replace(/^@/, "").toLowerCase());
			if (user) mentions[String(user.userID)] = value;
		}
		else if (entity.type == "bot_command") {
			// Parsed separately below.
		}
	}
	return { mentions, usernameMentions };
}

function normalizeMessage(message, updateType = "message") {
	const chat = message.chat || {};
	const from = message.from || {};
	const userInfo = asTelegramUser(from);
	const { mentions, usernameMentions } = mentionsFromMessage(message);
	const body = message.text || message.caption || "";
	const isGroup = ["group", "supergroup"].includes(chat.type);
	const reply = message.reply_to_message;
	const logMessageType = message.new_chat_members ? "log:subscribe"
		: message.left_chat_member ? "log:unsubscribe"
			: message.new_chat_title ? "log:thread-name"
				: message.new_chat_photo ? "log:thread-image"
					: message.delete_chat_photo ? "log:thread-image"
						: message.pinned_message ? "log:pin"
							: message.group_chat_created || message.supergroup_chat_created || message.channel_chat_created ? "log:group-created"
								: message.migrate_to_supergroup_chat_id || message.migrate_from_chat_id ? "log:thread-migrate"
									: message.successful_payment ? "log:payment"
										: undefined;
	const logMessageData = {};
	if (message.new_chat_members) {
		logMessageData.addedParticipants = message.new_chat_members.map(user => ({
			userFbId: String(user.id),
			fullName: asTelegramUser(user).name
		}));
	}
	if (message.left_chat_member) {
		logMessageData.leftParticipantFbId = String(message.left_chat_member.id);
		logMessageData.leftParticipant = asTelegramUser(message.left_chat_member);
	}
	if (message.new_chat_title) logMessageData.name = message.new_chat_title;
	if (message.pinned_message) logMessageData.pinnedMessageID = message.pinned_message.message_id;

	const eventType = logMessageType ? "event" : (reply ? "message_reply" : (updateType == "edited_message" ? "edited_message" : "message"));

	return {
		type: eventType,
		updateType,
		body,
		messageID: message.message_id,
		threadID: String(chat.id ?? ""),
		senderID: String(from.id ?? ""),
		author: String(from.id ?? ""),
		userID: String(from.id ?? ""),
		isGroup,
		mentions,
		usernameMentions,
		attachments: attachmentsFromMessage(message),
		messageReply: reply ? {
			messageID: reply.message_id,
			senderID: String(reply.from?.id ?? ""),
			body: reply.text || reply.caption || "",
			attachments: attachmentsFromMessage(reply),
			from: reply.from
		} : undefined,
		participantIDs: [],
		logMessageType,
		logMessageData,
		chat,
		threadName: chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(" ") || "",
		userInfo,
		from,
	 rawMessage: message,
		date: message.date ? message.date * 1000 : Date.now()
	};
}

function normalizeReaction(update) {
	const reaction = update.message_reaction || {};
	const newReactions = reaction.new_reaction || [];
	const first = newReactions[0];
	const emoji = first?.emoji || (first?.type == "custom_emoji" ? String(first.custom_emoji_id) : null);
	return {
		type: "message_reaction",
		updateType: "message_reaction",
		body: "",
		messageID: reaction.message_id,
		threadID: String(reaction.chat?.id ?? ""),
		senderID: String(reaction.user?.id ?? ""),
		author: String(reaction.user?.id ?? ""),
		userID: String(reaction.user?.id ?? ""),
		isGroup: ["group", "supergroup"].includes(reaction.chat?.type),
		mentions: {},
		usernameMentions: {},
		attachments: [],
		reaction: emoji,
		newReaction: newReactions,
		oldReaction: reaction.old_reaction || [],
		chat: reaction.chat || {},
		userInfo: asTelegramUser(reaction.user || {}),
		from: reaction.user || {},
		rawMessage: null,
		date: reaction.date ? reaction.date * 1000 : Date.now()
	};
}

function normalizeCallback(update) {
	const query = update.callback_query || {};
	const message = query.message || {};
	const from = query.from || {};
	return {
		type: "callback_query",
		updateType: "callback_query",
		body: "",
		messageID: message.message_id,
		threadID: String(message.chat?.id ?? from.id ?? ""),
		senderID: String(from.id ?? ""),
		author: String(from.id ?? ""),
		userID: String(from.id ?? ""),
		isGroup: ["group", "supergroup"].includes(message.chat?.type),
		mentions: {},
		usernameMentions: {},
		attachments: [],
		data: query.data || "",
		callbackQueryID: query.id,
		callback: query,
		chat: message.chat || {},
		userInfo: asTelegramUser(from),
		from,
		rawMessage: message || null,
		date: Date.now()
	};
}

function normalizeChatMember(update, kind) {
	const payload = update[kind] || {};
	const chat = payload.chat || {};
	const actor = payload.from || {};
	const memberUser = payload.new_chat_member?.user || payload.old_chat_member?.user || {};
	const newStatus = payload.new_chat_member?.status;
	const oldStatus = payload.old_chat_member?.status;
	const botID = String(global.TeleBot?.botID || "");
	const isBotMember = String(memberUser.id ?? "") === botID;
	let logMessageType;
	let logMessageData = {};
	const joined = ["member", "administrator", "creator", "restricted"].includes(newStatus) && (oldStatus == "left" || oldStatus == "kicked" || isBotMember && newStatus != "left" && newStatus != "kicked");
	const leftNow = ["left", "kicked"].includes(newStatus);
	// Only a genuine kick counts as leaving here. A voluntary leave arrives as a
	// left_chat_member service message, and kicked -> left (unban after /kick)
	// must not fire a second leave event.
	const kickedNow = newStatus == "kicked" && ["member", "administrator", "creator", "restricted"].includes(oldStatus);

	if (kind == "my_chat_member" && isBotMember) {
		if (newStatus == "member" || newStatus == "administrator" || newStatus == "creator") {
			logMessageType = "log:subscribe";
			logMessageData.addedParticipants = [{ userFbId: botID, fullName: asTelegramUser(memberUser).name }];
			logMessageData.botAdded = true;
		}
		else if (leftNow) {
			logMessageType = "log:unsubscribe";
			logMessageData.leftParticipantFbId = botID;
			logMessageData.botAdded = false;
		}
	}
	else if (joined) {
		logMessageType = "log:subscribe";
		logMessageData.addedParticipants = [{ userFbId: String(memberUser.id ?? ""), fullName: asTelegramUser(memberUser).name }];
	}
	else if (kickedNow) {
		logMessageType = "log:unsubscribe";
		logMessageData.leftParticipantFbId = String(memberUser.id ?? "");
	}
	else if (newStatus == "administrator" && oldStatus != "administrator") {
		logMessageType = "log:thread-admins";
		logMessageData.ADMIN_EVENT = "add_admin";
		logMessageData.TARGET_ID = String(memberUser.id ?? "");
	}
	else if (oldStatus == "administrator" && newStatus != "administrator") {
		logMessageType = "log:thread-admins";
		logMessageData.ADMIN_EVENT = "remove_admin";
		logMessageData.TARGET_ID = String(memberUser.id ?? "");
	}

	return {
		type: "event",
		updateType: kind,
		body: "",
		messageID: null,
		threadID: String(chat.id ?? ""),
		senderID: String(actor.id ?? ""),
		author: String(actor.id ?? ""),
		userID: String(actor.id ?? ""),
		isGroup: ["group", "supergroup"].includes(chat.type),
		mentions: {},
		usernameMentions: {},
		attachments: [],
		logMessageType,
		logMessageData,
		chatMember: payload,
		chat,
		threadName: chat.title || "",
		userInfo: asTelegramUser(actor),
		targetUser: asTelegramUser(memberUser),
		from: actor,
		rawMessage: null,
		date: payload.date ? payload.date * 1000 : Date.now()
	};
}

function normalizeUpdate(update) {
	if (!update || typeof update != "object") return null;
	if (update.message) return normalizeMessage(update.message, "message");
	if (update.edited_message) return normalizeMessage(update.edited_message, "edited_message");
	if (update.channel_post) return normalizeMessage(update.channel_post, "channel_post");
	if (update.edited_channel_post) return normalizeMessage(update.edited_channel_post, "edited_channel_post");
	if (update.message_reaction) return normalizeReaction(update);
	if (update.callback_query) return normalizeCallback(update);
	if (update.chat_member) return normalizeChatMember(update, "chat_member");
	if (update.my_chat_member) return normalizeChatMember(update, "my_chat_member");
	if (update.chat_join_request) {
		const request = update.chat_join_request;
		return {
			type: "event",
			updateType: "chat_join_request",
			body: "",
			messageID: null,
			threadID: String(request.chat?.id ?? ""),
			senderID: String(request.from?.id ?? ""),
			author: String(request.from?.id ?? ""),
			userID: String(request.from?.id ?? ""),
			isGroup: ["group", "supergroup"].includes(request.chat?.type),
			mentions: {},
			usernameMentions: {},
			attachments: [],
			logMessageType: "log:join-request",
			logMessageData: { userID: String(request.from?.id ?? "") },
			chat: request.chat || {},
			userInfo: asTelegramUser(request.from || {}),
			from: request.from || {},
			rawMessage: null,
			date: request.date ? request.date * 1000 : Date.now()
		};
	}
	if (update.inline_query) {
		const query = update.inline_query;
		return {
			type: "inline_query",
			updateType: "inline_query",
			body: query.query || "",
			messageID: null,
			threadID: String(query.from?.id ?? ""),
			senderID: String(query.from?.id ?? ""),
			author: String(query.from?.id ?? ""),
			userID: String(query.from?.id ?? ""),
			isGroup: false,
			mentions: {},
			usernameMentions: {},
			attachments: [],
			inlineQuery: query,
			chat: { id: query.from?.id, type: "private" },
			userInfo: asTelegramUser(query.from || {}),
			from: query.from || {},
			rawMessage: null,
			date: Date.now()
		};
	}
	return null;
}

function getRole(threadData, senderID) {
	const config = global.TeleBot?.config || {};
	const adminBot = (config.adminBot || []).map(String);
	if (!senderID) return 0;
	if (adminBot.includes(String(senderID))) return 2;
	const adminIDs = (threadData?.adminIDs || []).map(String);
	return adminIDs.includes(String(senderID)) ? 1 : 0;
}

function getRoleConfig(command, isGroup, threadData, commandName) {
	let roleConfig;
	if (typeof command.config.role == "number") {
		roleConfig = { onStart: command.config.role };
	}
	else if (command.config.role && typeof command.config.role == "object" && !Array.isArray(command.config.role)) {
		roleConfig = { ...command.config.role };
		if (roleConfig.onStart == null) roleConfig.onStart = 0;
	}
	else {
		roleConfig = { onStart: 0 };
	}
	if (isGroup) {
		const threadRole = threadData?.data?.setRole?.[commandName];
		if (threadRole != null) roleConfig.onStart = threadRole;
	}
	for (const key of ["onChat", "onStart", "onReaction", "onReply", "onCallback", "onEvent"]) {
		if (roleConfig[key] == null) roleConfig[key] = roleConfig.onStart;
	}
	return roleConfig;
}

function resolveCommandName(TeleBot, rawName, threadData) {
	let command = TeleBot.commands.get(rawName);
	if (command) return command;
	const aliasTarget = TeleBot.aliases.get(rawName);
	if (aliasTarget) return TeleBot.commands.get(aliasTarget);
	const aliasesData = threadData?.data?.aliases || {};
	for (const cmdName in aliasesData) {
		if (Array.isArray(aliasesData[cmdName]) && aliasesData[cmdName].includes(rawName)) {
			const found = TeleBot.commands.get(cmdName);
			if (found) return found;
		}
	}
	return null;
}

const centralLangCache = new Map();

function loadCentralLang(kind, langCode, commandName) {
	const cacheKey = `${kind}:${langCode}`;
	if (!centralLangCache.has(cacheKey)) {
		let data = {};
		try {
			const file = require("path").join(__dirname, "..", "..", "languages", kind === "events" ? "events" : "cmds", `${langCode}.js`);
			data = require(file);
		}
		catch { }
		centralLangCache.set(cacheKey, data && typeof data == "object" ? data : {});
	}
	return centralLangCache.get(cacheKey)?.[commandName] || {};
}

function createGetText2(command, langCode, prefix, kind = "cmds") {
	const commandType = command.config.countDown ? "command" : "command event";
	const commandName = command.config.name;
	const central = loadCentralLang(kind, langCode, commandName);
	const centralEn = langCode === "en" ? central : loadCentralLang(kind, "en", commandName);
	return function getLang(key, ...args) {
		let lang = command.langs?.[langCode]?.[key] ?? command.langs?.en?.[key] ?? central.text?.[key] ?? centralEn.text?.[key] ?? "";
		lang = global.utils.replaceShortcutInLang(lang, prefix, commandName);
		for (let i = args.length - 1; i >= 0; i--)
			lang = lang.replace(new RegExp(`%${i + 1}`, "g"), args[i]);
		return lang || `❌ Can't find text on language "${langCode}" for ${commandType} "${commandName}" with key "${key}"`;
	};
}

function isCommandBanned(commandName) {
	const banned = global.TeleBot?.configCommands?.commandBanned || {};
	if (Array.isArray(banned)) return banned.includes(commandName);
	if (banned && typeof banned == "object") return Boolean(banned[commandName]);
	return false;
}

function isBlocked(userData, threadData, senderID, threadID, isGroup, commandName, role) {
	const config = global.TeleBot?.config || {};
	const utils = global.utils;
	if (userData?.banned?.status) return { blocked: true, kind: "userBanned", info: userData.banned };
	if (config.adminOnly?.enable && role < 2 && !(config.adminOnly.ignoreCommand || []).includes(commandName)) {
		return { blocked: true, kind: "onlyAdminBot" };
	}
	const userListPass = !config.whiteListMode?.enable || (config.whiteListMode.whiteListIds || []).map(String).includes(String(senderID));
	const threadListPass = !config.whiteListModeThread?.enable || (config.whiteListModeThread.whiteListThreadIds || []).map(String).includes(String(threadID));
	if (config.whiteListMode?.enable && config.whiteListModeThread?.enable) {
		if (!userListPass && !threadListPass) return { blocked: true, kind: "onlyAdminBot" };
	}
	else if (!userListPass || !threadListPass) {
		return { blocked: true, kind: "onlyAdminBot" };
	}
	if (isCommandBanned(commandName)) return { blocked: true, kind: "commandBanned" };

	if (threadData?.data?.onlyAdminBox && role < 1 && !(threadData.data.ignoreCommanToOnlyAdminBox || []).includes(commandName)) {
		return { blocked: true, kind: "onlyAdminBox" };
	}
	if (threadData?.banned?.status) return { blocked: true, kind: "threadBanned", info: threadData.banned };
	return { blocked: false };
}

module.exports = function (bot, api, usersData, threadsData, globalData, dashBoardData) {
	return async function handleUpdate(ctxOrUpdate) {
		const update = ctxOrUpdate?.update || ctxOrUpdate?.rawUpdate || ctxOrUpdate;
		const event = normalizeUpdate(update);
		if (!event || !event.threadID) return;
		const TeleBot = global.TeleBot;
		const config = TeleBot.config;
		const { envCommands, envEvents, envGlobal } = TeleBot.configCommands || {};

		if (config.antiInbox && !event.isGroup && event.updateType != "inline_query") return;

		// Cache users for getUserInfo lookups.
		if (event.from?.id) {
			TeleBot.userCache.set(String(event.from.id), asTelegramUser(event.from));
		}
		if (event.userInfo?.userID) {
			TeleBot.userCache.set(String(event.userInfo.userID), event.userInfo);
		}

		await handlerCheckData(usersData, threadsData, event);

		let threadData = global.db.allThreadData.find(thread => String(thread.threadID) === String(event.threadID));
		let userData = global.db.allUserData.find(user => String(user.userID) === String(event.senderID));

		let hideNotiMessage = config.hideNotiMessage || {};
		if (typeof threadData?.settings?.hideNotiMessage == "object") hideNotiMessage = threadData.settings.hideNotiMessage;
		const prefix = global.utils.getPrefix(event.threadID);
		const role = getRole(threadData, event.senderID);
		const userLangPref = ["en", "ne", "ko"].includes(userData?.settings?.lang) ? userData.settings.lang : null;
		const threadLangPref = ["en", "ne", "ko"].includes(threadData?.data?.lang) ? threadData.data.lang : null;
		const langCode = userLangPref || threadLangPref || config.language || "en";

		if (threadData) event.participantIDs = (threadData.members || []).map(member => String(member.userID));
		event.prefix = prefix;

		// Refresh group metadata once per process for role checks.
		if (event.isGroup && threadData && !global.db.receivedTheFirstMessage[event.threadID]) {
			global.db.receivedTheFirstMessage[event.threadID] = true;
			threadsData.refreshInfo(event.threadID).catch(() => { });
		}

		const message = createMessage(bot, api, event);
		const parameters = {
			api,
			rawApi: bot.api,
			bot,
			usersData,
			threadsData,
			globalData,
			dashBoardData,
			message,
			event,
			userModel: null,
			threadModel: null,
			dashBoardModel: null,
			globalModel: null,
			prefix,
			langCode,
			role,
			envCommands: envCommands || {},
			envEvents: envEvents || {},
			envGlobal: envGlobal || {},
			client: global.client,
			utils: global.utils,
			TeleBot,
			removeCommandNameFromBody(body_, prefix_, commandName_) {
				const values = [body_, prefix_, commandName_];
				if (values.every(item => nullAndUndefined.includes(item)))
					throw new Error("Please provide body, prefix and commandName to use this function");
				return String(body_).replace(new RegExp(`^${prefix_}(\\s+|)${commandName_}`, "i"), "").trim();
			}
		};

		function setSyntaxError(command, commandName, kind = "cmds") {
			message.SyntaxError = async function () {
				const head = global.utils.getText({ lang: langCode, head: "handlerEvents" }, "commandSyntaxError", prefix, commandName);
				let guide = "";
				if (command) {
					const central = loadCentralLang(kind, langCode, commandName);
					guide = central.guide || (langCode !== "en" ? loadCentralLang(kind, "en", commandName).guide : "");
					if (!guide) {
						const cfg = command.config?.guide;
						guide = typeof cfg == "string" ? cfg : (cfg?.body || cfg?.[langCode] || cfg?.en || "");
					}
					guide = String(guide || "").trim();
				}
				if (guide) guide = global.utils.replaceShortcutInLang(guide, prefix, commandName);
				return message.reply(guide ? `${head}\n${guide}` : head);
			};
		}

		const logEventsCfg = config.logEvents || {};
		function eventLogEnabled(type) {
			if (logEventsCfg.disableAll) return false;
			if (type == "message_reaction") return logEventsCfg.message_reaction !== false;
			if (type == "callback_query") return logEventsCfg.callback_query !== false;
			if (type == "edited_message") return logEventsCfg.edited_message === true;
			if (type == "event") return logEventsCfg.event !== false;
			return logEventsCfg.message !== false;
		}

		function previewText(text, max = 120) {
			const flat = String(text || "").replace(/\s+/g, " ").trim();
			return flat.length > max ? `${flat.slice(0, max)}…` : flat;
		}

		function logUpdate() {
			if (!eventLogEnabled(event.type)) return;
			if (logEventsCfg.detailedChatLog) {
				try {
					global.utils.log.info("UPDATE RAW", `\n${JSON.stringify(update, null, 2)}`);
				}
				catch {
					global.utils.log.warn("UPDATE RAW", "Failed to serialize raw update as JSON");
				}
				return;
			}
			const chatLabel = `${threadData?.threadName || event.threadID} (${event.threadID})`;
			const userLabel = `${userData?.name || event.userInfo?.name || event.senderID} (${event.senderID})`;
			let detail = "";
			if (event.type == "message_reaction") {
				detail = ` reaction=${event.reaction || "(removed)"} on msg #${event.messageID}`;
			}
			else if (event.type == "callback_query") {
				detail = ` data="${event.data || ""}" on msg #${event.messageID}`;
			}
			else if (event.type == "event") {
				const payload = JSON.stringify(event.logMessageData || {}).slice(0, 160);
				detail = ` ${event.logMessageType || event.updateType || ""} ${payload}`;
			}
			else {
				const kinds = (event.attachments || []).map(item => item.type).join(",");
				const mentionIDs = Object.keys(event.mentions || {});
				detail = ` text="${previewText(event.body)}"`;
				if (kinds) detail += ` attachments=[${kinds}]`;
				if (event.messageReply) detail += ` replyTo=#${event.messageReply.messageID} from=${event.messageReply.senderID}`;
				if (mentionIDs.length) detail += ` mentions=[${mentionIDs.join(",")}]`;
			}
			global.utils.log.info("UPDATE", `${event.type} | chat ${chatLabel} | user ${userLabel}${detail}`);
		}

		function logHook(stage, commandName) {
			if (!eventLogEnabled(event.type)) return;
			global.utils.log.info(stage.toUpperCase(), `${commandName} | ${userData?.name || event.senderID} | ${event.senderID} | ${event.threadID}`);
		}

		async function reportError(stage, commandName, error) {
			const time = global.utils.getTime("DD/MM/YYYY HH:mm:ss");
			global.utils.log.err(stage.toUpperCase(), `An error occurred when calling ${stage} ${commandName}`, error);
			const stack = error?.stack ? error.stack.split("\n").slice(0, 5).join("\n") : JSON.stringify(error, null, 2);
			const key = stage == "onStart" ? "errorOccurred" : "errorOccurred2";
			try {
				await message.reply(global.utils.getText({ lang: langCode, head: "handlerEvents" }, key, time, commandName, global.utils.removeHomeDir(stack)));
			}
			catch { }
		}

		function blockedMessage(kind, info, commandName) {
			const utils = global.utils;
			if (kind == "userBanned" && !hideNotiMessage.userBanned)
				return utils.getText({ lang: langCode, head: "handlerEvents" }, "userBanned", info?.reason || "", info?.date || "", event.senderID);
			if (kind == "threadBanned" && !hideNotiMessage.threadBanned)
				return utils.getText({ lang: langCode, head: "handlerEvents" }, "threadBanned", info?.reason || "", info?.date || "", event.threadID);
			if (kind == "onlyAdminBox" && !threadData?.data?.hideNotiMessageOnlyAdminBox)
				return utils.getText({ lang: langCode, head: "handlerEvents" }, "onlyAdminBox");
			if (kind == "onlyAdminBot" && !hideNotiMessage.adminOnly)
				return utils.getText({ lang: langCode, head: "handlerEvents" }, "onlyAdminBot");
			if (kind == "commandBanned")
				return global.utils.getText({ lang: langCode, head: "handlerEvents" }, "commandBanned", commandName);
			return null;
		}

		async function checkBlocked(commandName) {
			const result = isBlocked(userData, threadData, event.senderID, event.threadID, event.isGroup, commandName, role);
			if (!result.blocked) return false;
			global.utils.log.warn("BLOCKED", `${commandName} blocked (${result.kind}) | user ${event.senderID} | chat ${event.threadID}`);
			const text = blockedMessage(result.kind, result.info, commandName);
			if (text) await message.reply(text).catch(() => { });
			return true;
		}

		// Owner/participant validator: entries may record who started the flow
		// (`author`) and who else is allowed to interact (`participants`, games).
		// Entries without an author keep the legacy allow-all behavior.
		function isEntryAuthorized(entry) {
			if (!entry || entry.author == null) return true;
			if (String(entry.author) === String(event.senderID)) return true;
			const participants = Array.isArray(entry.participants) ? entry.participants.map(String) : [];
			return participants.includes(String(event.senderID));
		}

		async function notifyNotForYou() {
			const text = global.utils.getText({ lang: langCode, head: "handlerEvents" }, "notForYou");
			global.utils.log.warn("VALIDATOR", `Blocked non-owner interaction | user ${event.senderID} | chat ${event.threadID}`);
			try {
				await bot.api.sendMessage({ chat_id: Number(event.senderID), text });
			}
			catch { }
		}

		function checkRole(command, commandName, stage) {
			const roleConfig = getRoleConfig(command, event.isGroup, threadData, commandName);
			const needRole = roleConfig[stage] ?? roleConfig.onStart;
			if (needRole <= role) return { ok: true };
			const hideKey = stage == "onReply" ? "needRoleToUseCmdOnReply" : stage == "onReaction" ? "needRoleToUseCmdOnReaction" : "needRoleToUseCmd";
			if (hideNotiMessage[hideKey]) return { ok: false, silent: true };
			const text = needRole == 1
				? global.utils.getText({ lang: langCode, head: "handlerEvents" }, stage == "onStart" ? "onlyAdmin" : "onlyAdminToUseOnReply", commandName)
				: global.utils.getText({ lang: langCode, head: "handlerEvents" }, stage == "onStart" ? "onlyAdminBot2" : "onlyAdminBot2ToUseOnReply", commandName);
			return { ok: false, text };
		}

		let isUserCallCommand = false;

		async function onStart() {
			const body = event.body || "";
			if (!body.startsWith(prefix)) return;
			const rest = body.slice(prefix.length).trim();
			if (!rest) {
				if (!hideNotiMessage.commandNotFound) {
					await message.reply(global.utils.getText({ lang: langCode, head: "handlerEvents" }, "commandNotFound2", prefix)).catch(() => { });
				}
				return;
			}
			const parts = rest.split(/ +/);
			let rawName = parts.shift().toLowerCase();
			const args = parts;
			if (rawName.includes("@")) {
				const [base, mention] = rawName.split("@");
				const botUsername = TeleBot.botInfo?.username || TeleBot.botUsername || "";
				if (botUsername && mention.toLowerCase() !== String(botUsername).toLowerCase()) return;
				rawName = base;
			}
			let command = resolveCommandName(TeleBot, rawName, threadData);
			let commandName = command?.config.name || rawName;
			setSyntaxError(command, commandName);

			if (!command) {
				global.utils.log.warn("COMMAND", `Command not found: "${commandName}" | user ${event.senderID} | chat ${event.threadID}`);
				if (!hideNotiMessage.commandNotFound) {
					await message.reply(global.utils.getText(
						{ lang: langCode, head: "handlerEvents" },
						commandName ? "commandNotFound" : "commandNotFound2",
						...(commandName ? [commandName, prefix] : [prefix])
					)).catch(() => { });
				}
				return;
			}

			if (await checkBlocked(commandName)) return;
			const permission = checkRole(command, commandName, "onStart");
			if (!permission.ok) {
				global.utils.log.warn("PERMISSION", `${commandName} denied (need role ${role}) | user ${event.senderID} | chat ${event.threadID}`);
				if (permission.text) await message.reply(permission.text).catch(() => { });
				return;
			}

			const dateNow = Date.now();
			if (!global.client.countDown[commandName]) global.client.countDown[commandName] = {};
			const timestamps = global.client.countDown[commandName];
			let cooldownSeconds = command.config.countDown;
			if (!cooldownSeconds && cooldownSeconds != 0 || isNaN(cooldownSeconds)) cooldownSeconds = 1;
			const cooldownMs = cooldownSeconds * 1000;
			if (timestamps[event.senderID]) {
				const expirationTime = timestamps[event.senderID] + cooldownMs;
				if (dateNow < expirationTime) {
					global.utils.log.warn("COOLDOWN", `${commandName} cooldown | user ${event.senderID} | chat ${event.threadID} | wait ${(((expirationTime - dateNow) / 1000)).toFixed(1)}s`);
					await message.reply(global.utils.getText(
						{ lang: langCode, head: "handlerEvents" },
						"waitingForCommand",
						((expirationTime - dateNow) / 1000).toString().slice(0, 3)
					)).catch(() => { });
					return;
				}
			}

			isUserCallCommand = true;
			try {
				(async () => {
					try {
						const analytics = await globalData.get("analytics", "data", {});
						analytics[commandName] = (analytics[commandName] || 0) + 1;
						await globalData.set("analytics", analytics, "data");
					}
					catch { }
				})();
				await command.onStart({
					...parameters,
					args,
					commandName,
					getLang: createGetText2(command, langCode, prefix),
					removeCommandNameFromBody(body_, prefix_, commandName_) {
						if (arguments.length) {
							if (typeof body_ != "string") throw new Error(`The first argument (body) must be a string, but got "${getType(body_)}"`);
							if (typeof prefix_ != "string") throw new Error(`The second argument (prefix) must be a string, but got "${getType(prefix_)}"`);
							if (typeof commandName_ != "string") throw new Error(`The third argument (commandName) must be a string, but got "${getType(commandName_)}"`);
							return body_.replace(new RegExp(`^${prefix_}(\\s+|)${commandName_}`, "i"), "").trim();
						}
						return body.replace(new RegExp(`^${prefix}(\\s+|)${commandName}`, "i"), "").trim();
					}
				});
				timestamps[event.senderID] = dateNow;
				if (!config.logEvents?.disableAll && config.logEvents?.message !== false) {
					global.utils.log.info("CALL COMMAND", `${commandName} | ${userData?.name || event.senderID} | ${event.senderID} | ${event.threadID} | ${args.join(" ")}`);
				}
			}
			catch (error) {
				await reportError("command", commandName, error);
			}
		}

		async function runHooks(names, stage, extra = {}) {
			for (const name of names) {
				const command = TeleBot.commands.get(name);
				if (!command) continue;
				const commandName = command.config.name;
				const permission = checkRole(command, commandName, stage);
				if (!permission.ok) continue;
				setSyntaxError(command, commandName, stage == "onEvent" || stage == "onAnyEvent" ? "events" : "cmds");
				try {
					const fn = command[stage];
					if (typeof fn != "function") continue;
					const result = await fn({
						...parameters,
						...extra,
						isUserCallCommand,
						args: event.body ? event.body.split(/ +/) : [],
						commandName,
						getLang: createGetText2(command, langCode, prefix, stage == "onEvent" || stage == "onAnyEvent" ? "events" : "cmds")
					});
					if (typeof result == "function") {
						if (await checkBlocked(commandName)) continue;
						await result();
						logHook(stage, commandName);
					}
					else {
						logHook(stage, commandName);
					}
				}
				catch (error) {
					await reportError(stage, commandName, error);
				}
			}
		}

		async function onChat() {
			await runHooks(TeleBot.onChat || [], "onChat");
		}

		async function onFirstChat() {
			const allOnFirstChat = TeleBot.onFirstChat || [];
			for (const entry of allOnFirstChat) {
				const { commandName, threadIDsChattedFirstTime } = entry;
				if (threadIDsChattedFirstTime.includes(String(event.threadID))) continue;
				const command = TeleBot.commands.get(commandName);
				if (!command) continue;
				entry.threadIDsChattedFirstTime.push(String(event.threadID));
				if (typeof command.onFirstChat != "function") continue;
				setSyntaxError(command, commandName);
				try {
					const result = await command.onFirstChat({
						...parameters,
						isUserCallCommand,
						args: event.body ? event.body.split(/ +/) : [],
						commandName,
						getLang: createGetText2(command, langCode, prefix)
					});
					if (typeof result == "function") {
						if (await checkBlocked(commandName)) continue;
						await result();
					}
					logHook("onFirstChat", commandName);
				}
				catch (error) {
					await reportError("onFirstChat", commandName, error);
				}
			}
		}

		async function onAnyEvent() {
			await runHooks(TeleBot.onAnyEvent || [], "onAnyEvent");
		}

		async function onEvent() {
			await runHooks(TeleBot.onEvent || [], "onEvent");
		}

		async function handlerEvent() {
			for (const [key, eventCommand] of TeleBot.eventCommands.entries()) {
				const commandName = eventCommand.config.name;
				setSyntaxError(eventCommand, commandName, "events");
				try {
					// Welcome/leave speak to the joining/leaving user: prefer their
					// own language preference over the actor's when known.
					let effectiveLang = langCode;
					if (event.logMessageType == "log:subscribe" || event.logMessageType == "log:unsubscribe") {
						const targetId = event.logMessageType == "log:subscribe"
							? event.logMessageData?.addedParticipants?.[0]?.userFbId
							: event.logMessageData?.leftParticipantFbId;
						const targetUser = targetId ? global.db.allUserData.find(item => String(item.userID) === String(targetId)) : null;
						if (targetUser?.settings?.lang && ["en", "ne", "ko"].includes(targetUser.settings.lang))
							effectiveLang = targetUser.settings.lang;
					}
					const handler = await eventCommand.onStart({
						...parameters,
						commandName,
						getLang: createGetText2(eventCommand, effectiveLang, prefix, "events"),
						args: []
					});
					if (typeof handler == "function") {
						await handler();
						if (!config.logEvents?.disableAll && config.logEvents?.event !== false) {
							global.utils.log.info("EVENT COMMAND", `Event: ${commandName} | ${event.author} | ${userData?.name || ""} | ${event.threadID}`);
						}
					}
				}
				catch (error) {
					await reportError("event", commandName, error);
				}
				void key;
			}
		}

		async function onReply() {
			if (!event.messageReply) return;
			const Reply = TeleBot.onReply.get(event.messageReply.messageID);
			if (!Reply) return;
			Reply.delete = () => TeleBot.onReply.delete(event.messageID);
			const commandName = Reply.commandName;
			if (!commandName) {
				await message.reply(global.utils.getText({ lang: langCode, head: "handlerEvents" }, "cannotFindCommandName")).catch(() => { });
				return global.utils.log.err("ONREPLY", "Can't find command name to execute this reply!", Reply);
			}
			const command = TeleBot.commands.get(commandName);
			if (!command) {
				await message.reply(global.utils.getText({ lang: langCode, head: "handlerEvents" }, "cannotFindCommand", commandName)).catch(() => { });
				return global.utils.log.err("ONREPLY", `Command "${commandName}" not found`, Reply);
			}
			if (!isEntryAuthorized(Reply)) {
				await notifyNotForYou();
				try { await message.unsend(event.messageID); } catch { }
				return;
			}
			const permission = checkRole(command, commandName, "onReply");
			if (!permission.ok) {
				if (permission.text) await message.reply(permission.text).catch(() => { });
				return;
			}
			if (typeof command.onReply != "function") return;
			setSyntaxError(command, commandName);
			try {
				if (await checkBlocked(commandName)) return;
				await command.onReply({
					...parameters,
					Reply,
					args: event.body ? event.body.split(/ +/) : [],
					commandName,
					getLang: createGetText2(command, langCode, prefix)
				});
				global.utils.log.info("ONREPLY", `${commandName} | ${userData?.name || event.senderID} | ${event.senderID} | ${event.threadID}`);
			}
			catch (error) {
				await reportError("onReply", commandName, error);
			}
		}

		async function onReaction() {
			const Reaction = TeleBot.onReaction.get(event.messageID);
			if (!Reaction) return;
			Reaction.delete = () => TeleBot.onReaction.delete(event.messageID);
			const commandName = Reaction.commandName;
			if (!commandName) {
				await message.reply(global.utils.getText({ lang: langCode, head: "handlerEvents" }, "cannotFindCommandName")).catch(() => { });
				return global.utils.log.err("ONREACTION", "Can't find command name to execute this reaction!", Reaction);
			}
			const command = TeleBot.commands.get(commandName);
			if (!command) {
				await message.reply(global.utils.getText({ lang: langCode, head: "handlerEvents" }, "cannotFindCommand", commandName)).catch(() => { });
				return global.utils.log.err("ONREACTION", `Command "${commandName}" not found`, Reaction);
			}
			if (!isEntryAuthorized(Reaction)) {
				global.utils.log.warn("VALIDATOR", `Reaction by non-owner blocked | user ${event.senderID} | chat ${event.threadID} | command ${commandName}`);
				return;
			}
			const permission = checkRole(command, commandName, "onReaction");
			if (!permission.ok) {
				if (permission.text) await message.reply(permission.text).catch(() => { });
				return;
			}
			if (typeof command.onReaction != "function") return;
			setSyntaxError(command, commandName);
			try {
				if (await checkBlocked(commandName)) return;
				await command.onReaction({
					...parameters,
					Reaction,
					args: [],
					commandName,
					getLang: createGetText2(command, langCode, prefix)
				});
				global.utils.log.info("ONREACTION", `${commandName} | ${userData?.name || event.senderID} | ${event.senderID} | ${event.threadID} | ${event.reaction || ""}`);
			}
			catch (error) {
				await reportError("onReaction", commandName, error);
			}
		}

		async function onCallback() {
			const data = event.data || "";
			let Callback = TeleBot.onCallback.get(data);
			let commandName = Callback?.commandName;
			if (!Callback) {
				// Convention: callback_data "<commandName>:<payload>" routes to that command.
				const prefixName = String(data).split(":")[0].toLowerCase();
				const routed = TeleBot.commands.get(prefixName);
				if (routed && typeof routed.onCallback == "function") {
					Callback = { commandName: routed.config.name, data };
					commandName = routed.config.name;
				}
			}
			if (!Callback || !commandName) return;
			const command = TeleBot.commands.get(commandName);
			if (!command || typeof command.onCallback != "function") return;
			if (!isEntryAuthorized(Callback)) {
				global.utils.log.warn("VALIDATOR", `Button tap by non-owner denied | user ${event.senderID} | chat ${event.threadID} | command ${commandName}`);
				try {
					await api.answerCallbackQuery(
						event.callbackQueryID,
						global.utils.getText({ lang: langCode, head: "handlerEvents" }, "notForYou"),
						{ show_alert: true }
					);
				}
				catch { }
				return;
			}
			const permission = checkRole(command, commandName, "onCallback");
			if (!permission.ok) return;
			setSyntaxError(command, commandName);
			try {
				if (await checkBlocked(commandName)) return;
				Callback.delete = () => TeleBot.onCallback.delete(data);
				await command.onCallback({
					...parameters,
					Callback,
					args: [],
					commandName,
					getLang: createGetText2(command, langCode, prefix)
				});
			}
			catch (error) {
				await reportError("onCallback", commandName, error);
			}
			finally {
				try {
					await api.answerCallbackQuery(event.callbackQueryID, "");
				}
				catch { }
			}
		}

		// Dispatch
		logUpdate();
		if (config.gban?.enable && role < 2) {
			await refreshGban(config);
			const senderID = String(event.senderID);
			if (gbanIds.has(senderID)) {
				const gbanEntry = gbanById.get(senderID) || {};
				global.utils.log.warn("GBAN", `Globally banned user blocked | user ${event.senderID} | chat ${event.threadID} | reason "${gbanEntry.reason || ""}"`);
				let text = "You are globally banned from using this bot.";
				if (gbanEntry.reason) text += `\nReason: ${gbanEntry.reason}`;
				if (gbanEntry.date) text += `\nBan date: ${gbanEntry.date}`;
				await message.reply(text).catch(() => { });
				return;
			}
		}
		await onAnyEvent();
		switch (event.type) {
			case "message":
			case "message_reply":
			case "edited_message":
				await onFirstChat();
				await onChat();
				await onStart();
				await onReply();
				break;
			case "event":
				await handlerEvent();
				await onEvent();
				if (event.logMessageType?.startsWith("log:thread")) {
					threadsData.refreshInfo(event.threadID).catch(() => { });
				}
				break;
			case "callback_query":
				await handlerEvent();
				await onCallback();
				break;
			case "message_reaction":
				await onReaction();
				break;
			default:
				break;
		}
	};
};
