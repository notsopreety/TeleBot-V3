const fs = require("fs");
const { InputFile } = require("node-telegram-bot-api");
const { chunkText, getExtFromUrl, isUrl, clone } = require("../utils.js");

const PHOTO_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);
const VIDEO_EXTS = new Set(["mp4", "mov", "webm", "mkv"]);
const AUDIO_EXTS = new Set(["mp3", "ogg", "oga", "m4a", "wav"]);
const VOICE_EXTS = new Set(["ogg", "oga"]);

function normalizeAttachmentItem(item) {
	if (item == null) return null;
	if (typeof item == "string") return { value: item };
	if (Buffer.isBuffer(item) || item instanceof Uint8Array) return { value: item };
	if (item instanceof Blob) return { value: item };
	if (typeof item == "object") {
		if (item.file_id) return { value: item.file_id, type: item.type || undefined, duration: item.duration, title: item.title, performer: item.performer, thumb: item.thumb || item.thumbnail };
		if (item.url) return { value: item.url, type: item.type || undefined, filename: item.filename, duration: item.duration, title: item.title, performer: item.performer, thumb: item.thumb || item.thumbnail };
		if (item.path) return { value: item.path, type: item.type || undefined, isPath: true };
		if (item.buffer) return { value: item.buffer, type: item.type || undefined, filename: item.filename || item.name };
		if (item.stream) return { value: item.stream, type: item.type || undefined, filename: item.filename || item.name };
		if (item.fileId) return { value: item.fileId, type: item.type || undefined };
		// Raw Telegram file objects (photo/file/document)
		if (item.fileId || item.file_id) return { value: item.fileId || item.file_id };
		if (item.path) return { value: item.path, isPath: true };
	}
	return { value: item };
}

function attachmentType(item, hint) {
	const explicit = hint || item?.type;
	if (explicit) {
		const map = {
			photo: "sendPhoto",
			image: "sendPhoto",
			video: "sendVideo",
			audio: "sendAudio",
			voice: "sendVoice",
			document: "sendDocument",
			animation: "sendAnimation",
			gif: "sendAnimation",
			sticker: "sendSticker"
		};
		if (map[explicit]) return map[explicit];
	}
	const value = item?.value;
	if (typeof value == "string") {
		if (isUrl(value)) {
			const ext = getExtFromUrl(value);
			if (PHOTO_EXTS.has(ext)) return "sendPhoto";
			if (ext == "gif") return "sendAnimation";
			if (VIDEO_EXTS.has(ext)) return "sendVideo";
			if (AUDIO_EXTS.has(ext)) return "sendAudio";
			return "sendDocument";
		}
		// file_id: infer only from explicit hint, otherwise send as document.
		return "sendDocument";
	}
	const filename = item?.filename || "";
	const ext = getExtFromUrl(filename);
	if (PHOTO_EXTS.has(ext)) return "sendPhoto";
	if (ext == "gif") return "sendAnimation";
	if (VIDEO_EXTS.has(ext)) return "sendVideo";
	if (AUDIO_EXTS.has(ext)) return "sendAudio";
	return "sendDocument";
}

async function toUploadable(item) {
	const value = item?.value;
	if (typeof value == "string") {
		if (item.isPath) {
			const buffer = await fs.promises.readFile(value);
			return new InputFile(buffer, { filename: item.filename || value.split(/[\\/]/).pop() });
		}
		if (typeof item.stream != "undefined") return item;
		// URL or file_id: pass through.
		return value;
	}
	if (Buffer.isBuffer(value) || value instanceof Uint8Array || value instanceof Blob) {
		return new InputFile(value, { filename: item.filename || item.name || "file.bin" });
	}
	if (value && typeof value.pipe == "function") {
		// Node readable stream: buffer it once for replay-friendly uploads.
		const chunks = [];
		for await (const chunk of value) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
		return new InputFile(Buffer.concat(chunks), { filename: item.filename || item.name || "file.bin" });
	}
	return value;
}

function mediaGroupItemType(method) {
	if (method == "sendPhoto") return "photo";
	if (method == "sendVideo") return "video";
	if (method == "sendAnimation") return "animation";
	if (method == "sendAudio") return "audio";
	return "document";
}

function buildMentionEntities(text, mentions = []) {
	if (!mentions?.length || !text) return undefined;
	const entities = [];
	const used = [];
	mentions.forEach((mention) => {
		const userID = Number(mention.id ?? mention.userID ?? mention.userId);
		const tag = mention.tag != null ? String(mention.tag) : null;
		const name = mention.name ? String(mention.name) : null;
		if (!Number.isFinite(userID)) return;
		let offset = -1;
		let length = 0;
		if (tag) {
			offset = text.indexOf(tag);
			if (offset === -1) return;
			length = tag.length;
		}
		else if (name) {
			offset = text.indexOf(name);
			if (offset === -1) return;
			length = name.length;
		}
		else return;
		if (used.some(range => offset < range[0] + range[1] && offset + length > range[0])) return;
		used.push([offset, length]);
		entities.push({
			type: "text_mention",
			offset,
			length,
			user: {
				id: userID,
				is_bot: Boolean(mention.isBot),
				first_name: name || tag.replace(/^@/, "") || String(userID)
			}
		});
	});
	return entities.length ? entities : undefined;
}

function normalizeForm(form) {
	if (typeof form == "string") return { text: form };
	if (form == null) return { text: "" };
	if (typeof form != "object") return { text: String(form) };
	const text = form.text ?? form.body ?? form.caption ?? "";
	const attachment = form.attachment ?? form.attachments;
	const normalized = {
		text: text == null ? "" : String(text),
		attachment,
		mentions: form.mentions,
		parse_mode: form.parse_mode,
		caption: form.caption != null ? String(form.caption) : undefined,
		entities: form.entities,
		reply_markup: normalizeMarkup(form.reply_markup),
		reply_to_message_id: form.reply_to_message_id,
		disable_web_page_preview: form.disable_web_page_preview,
		message_thread_id: form.message_thread_id,
		allow_sending_without_reply: form.allow_sending_without_reply
	};
	return normalized;
}

function normalizeMarkup(markup) {
	if (markup && typeof markup.build == "function") {
		try {
			return markup.build();
		}
		catch {
			return markup;
		}
	}
	return markup;
}

function augment(sent) {
	if (!sent || typeof sent != "object") return sent;
	return { ...sent, messageID: sent.message_id, threadID: sent.chat?.id };
}

async function sendMediaGroup(api, chatId, items, caption, sharedOptions = {}) {
	const media = [];
	for (let index = 0; index < items.length; index++) {
		const item = items[index];
		const type = mediaGroupItemType(attachmentType(item));
		const mediaItem = { type, media: await toUploadable(item) };
		if (index == 0 && caption) mediaItem.caption = caption;
		media.push(mediaItem);
	}
	const sentAll = await api.sendMediaGroup({
		chat_id: chatId,
		media,
		reply_to_message_id: sharedOptions.reply_to_message_id,
		reply_markup: sharedOptions.reply_markup,
		message_thread_id: sharedOptions.message_thread_id
	});
	const first = augment(sentAll[0]);
	// Media-group replies can point at any photo in the album, so callers that
	// expect replies/reactions should register every message id from here.
	first.allMessages = sentAll.map(augment);
	return first;
}

async function sendOneAttachment(api, chatId, item, caption, sharedOptions = {}) {
	const method = attachmentType(item);
	const media = await toUploadable(item);
	const params = {
		chat_id: chatId,
		reply_to_message_id: sharedOptions.reply_to_message_id,
		reply_markup: sharedOptions.reply_markup,
		message_thread_id: sharedOptions.message_thread_id
	};
	if (method == "sendPhoto") params.photo = media;
	else if (method == "sendVideo") params.video = media;
	else if (method == "sendAnimation") params.animation = media;
	else if (method == "sendAudio") {
		params.audio = media;
		if (item.duration) params.duration = item.duration;
		if (item.title) params.title = item.title;
		if (item.performer) params.performer = item.performer;
		if (item.thumb) params.thumb = item.thumb;
	}
	else if (method == "sendVoice") params.voice = media;
	else if (method == "sendSticker") params.sticker = media;
	else params.document = media;
	if (caption) params.caption = caption;
	try {
		const sent = await api[method](params);
		return augment(sent);
	}
	catch (error) {
		// Replying to a deleted/unknown message: resend without the reply link.
		if (params.reply_to_message_id && /message to be replied not found/i.test(String(error?.message || error))) {
			const retry = { ...params };
			delete retry.reply_to_message_id;
			return augment(await api[method](retry));
		}
		throw error;
	}
}

function defaultParseMode() {
	return global.TeleBot?.config?.optionsTelegram?.parseMode || undefined;
}

async function sendText(api, chatId, text, form = {}, sharedOptions = {}) {
	const chunks = chunkText(text);
	const sentMessages = [];
	for (let index = 0; index < chunks.length; index++) {
		const chunk = chunks[index];
		const entities = form.entities || buildMentionEntities(chunk, form.mentions);
		// Explicit form.parse_mode wins (false disables). Mention entities need
		// raw offsets, so they suppress the default parse mode.
		let parseMode;
		if (form.parse_mode === false) parseMode = undefined;
		else if (form.parse_mode) parseMode = form.parse_mode;
		else if (entities) parseMode = undefined;
		else parseMode = defaultParseMode();
		const params = {
			chat_id: chatId,
			text: chunk,
			parse_mode: parseMode,
			entities,
			reply_to_message_id: index == 0 ? (sharedOptions.reply_to_message_id ?? form.reply_to_message_id) : undefined,
			reply_markup: index == 0 ? (form.reply_markup || sharedOptions.reply_markup) : undefined,
			message_thread_id: sharedOptions.message_thread_id,
			link_preview_options: form.disable_web_page_preview ? { is_disabled: true } : form.link_preview_options,
			allow_sending_without_reply: form.allow_sending_without_reply
		};
		// Avoid undefined reply_markup noise for some strict validators.
		if (!params.reply_markup) delete params.reply_markup;
		let sent;
		try {
			sent = await api.sendMessage(params);
		}
		catch (error) {
			const messageText = String(error?.message || error);
			// Replying to a deleted/unknown message: resend without the reply link.
			if (params.reply_to_message_id && /message to be replied not found/i.test(messageText)) {
				const retry = { ...params };
				delete retry.reply_to_message_id;
				sent = await api.sendMessage(retry);
			}
			// Telegram rejected the markup (unbalanced * _ ` etc.): resend plain.
			else if (params.parse_mode && /parse entities|can't parse|Bad Request/i.test(messageText)) {
				const retry = { ...params };
				delete retry.parse_mode;
				sent = await api.sendMessage(retry);
			}
			else throw error;
		}
		sentMessages.push(augment(sent));
	}
	return sentMessages[0];
}

async function sendToChat(bot, chatId, form, options = {}) {
	if (!bot?.api) throw new Error("Bot is not initialized");
	const normalized = normalizeForm(form);
	const merged = {
		...normalized,
		reply_to_message_id: options.reply_to_message_id ?? normalized.reply_to_message_id,
		reply_markup: normalizeMarkup(options.reply_markup ?? normalized.reply_markup),
		parse_mode: options.parse_mode ?? normalized.parse_mode,
		message_thread_id: options.message_thread_id ?? normalized.message_thread_id
	};
	const text = merged.text || "";
	const caption = merged.caption && text ? merged.caption : text;
	const attachments = (Array.isArray(merged.attachment) ? merged.attachment : merged.attachment ? [merged.attachment] : [])
		.map(normalizeAttachmentItem)
		.filter(Boolean);

	if (!attachments.length) {
		if (!text) return null;
		return sendText(bot.api, chatId, text, merged, merged);
	}

	if (attachments.length > 1) {
		const allMedia = attachments.every(item => ["sendPhoto", "sendVideo", "sendAnimation"].includes(attachmentType(item)));
		if (allMedia) {
			const sentGroup = await sendMediaGroup(bot.api, chatId, attachments, caption.length <= 1024 ? (caption || undefined) : undefined, merged);
			if (caption && caption.length > 1024) {
				await sendText(bot.api, chatId, caption, merged, {});
			}
			return sentGroup;
		}
		let firstSent = null;
		for (let index = 0; index < attachments.length; index++) {
			const sent = await sendOneAttachment(bot.api, chatId, attachments[index], index == 0 && caption.length <= 1024 ? caption : undefined, index == 0 ? merged : {});
			if (!firstSent) firstSent = sent;
		}
		if (caption && caption.length > 1024) await sendText(bot.api, chatId, caption, merged, {});
		return firstSent;
	}

	const single = await sendOneAttachment(bot.api, chatId, attachments[0], caption || undefined, merged);
	if (caption && caption.length > 1024) await sendText(bot.api, chatId, caption, merged, {});
	return single;
}

module.exports = {
	normalizeForm,
	normalizeAttachmentItem,
	attachmentType,
	buildMentionEntities,
	augment,
	sendToChat
};
