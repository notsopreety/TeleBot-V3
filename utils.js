const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const axios = require("axios");
const moment = require("moment-timezone");
const log = require("./logger/log.js");

const { colors } = log;

// Telegram markup/file builders from node-telegram-bot-api (optional but present).
let telegramBuilders = {};
let telegramFromPath = null;
try {
	const tg = require("node-telegram-bot-api");
	telegramBuilders = {
		InlineKeyboardBuilder: tg.InlineKeyboardBuilder,
		ReplyKeyboardBuilder: tg.ReplyKeyboardBuilder,
		EntityBuilder: tg.EntityBuilder,
		InputFile: tg.InputFile,
		MediaGroupBuilder: tg.MediaGroupBuilder
	};
}
catch { }
try {
	telegramFromPath = require("node-telegram-bot-api/node").fromPath;
}
catch { }

let telegramGradient = null;
try {
	const gradientModule = require("gradient-string");
	telegramGradient = typeof gradientModule == "function" ? gradientModule : gradientModule.default;
}
catch { }

function inlineKeyboard(rows = []) {
	const { InlineKeyboardBuilder } = telegramBuilders;
	if (!InlineKeyboardBuilder) return { inline_keyboard: rows };
	const builder = new InlineKeyboardBuilder();
	rows.forEach((row, rowIndex) => {
		if (rowIndex > 0) builder.row();
		for (const button of row || []) {
			if (button.url) builder.url(button.text, button.url);
			else if (button.web_app) builder.webApp(button.text, button.web_app);
			else if (button.login_url) builder.loginUrl(button.text, button.login_url);
			else if (button.switch_inline_query_current_chat != null) builder.switchInlineCurrent(button.text, button.switch_inline_query_current_chat);
			else if (button.switch_inline_query != null) builder.switchInline(button.text, button.switch_inline_query);
			else if (button.copy_text?.text) builder.copyText(button.text, button.copy_text.text);
			else if (button.pay) builder.pay(button.text);
			else builder.text(button.text, button.callback_data || button.data || "");
		}
	});
	return builder.build();
}

function replyKeyboard(rows = [], options = {}) {
	const { ReplyKeyboardBuilder } = telegramBuilders;
	if (!ReplyKeyboardBuilder) return { keyboard: rows.map(row => row.map(text => ({ text: String(text) }))) };
	const builder = new ReplyKeyboardBuilder();
	rows.forEach((row, rowIndex) => {
		if (rowIndex > 0) builder.row();
		for (const button of row || []) {
			if (button && typeof button == "object" && button.request_contact) builder.requestContact(button.text);
			else if (button && typeof button == "object" && button.request_location) builder.requestLocation(button.text);
			else if (button && typeof button == "object" && button.web_app) builder.webApp(button.text, button.web_app);
			else builder.text(typeof button == "string" ? button : button.text);
		}
	});
	return builder.build(options);
}

class CustomError extends Error {
	constructor({ name = "Error", message = "" }) {
		super(message);
		this.name = name;
	}
}

class TaskQueue {
	constructor() {
		this.queue = [];
		this.running = false;
	}
	push(task) {
		return new Promise((resolve, reject) => {
			this.queue.push({ task, resolve, reject });
			this.next();
		});
	}
	async next() {
		if (this.running) return;
		const item = this.queue.shift();
		if (!item) return;
		this.running = true;
		try {
			item.resolve(await item.task());
		}
		catch (error) {
			item.reject(error);
		}
		finally {
			this.running = false;
			this.next();
		}
	}
}

function getType(value) {
	return Object.prototype.toString.call(value).slice(8, -1);
}

function isNumber(value) {
	return !isNaN(value) && value !== "" && value !== null && value !== undefined;
}

function clone(value) {
	return value === undefined ? value : structuredClone(value);
}

function getPath(object, pathValue, defaultValue) {
	if (!pathValue) return object;
	const keys = Array.isArray(pathValue) ? pathValue : String(pathValue).split(".");
	let current = object;
	for (const key of keys) {
		if (current == null || typeof current != "object" || !(key in current))
			return defaultValue;
		current = current[key];
	}
	return current === undefined ? defaultValue : current;
}

function setPath(object, pathValue, value) {
	const keys = Array.isArray(pathValue) ? pathValue : String(pathValue).split(".");
	let current = object;
	for (let i = 0; i < keys.length - 1; i++) {
		const key = keys[i];
		if (current[key] == null || typeof current[key] != "object")
			current[key] = isNaN(keys[i + 1]) ? {} : [];
		current = current[key];
	}
	current[keys[keys.length - 1]] = value;
	return object;
}

function unsetPath(object, pathValue) {
	const keys = Array.isArray(pathValue) ? pathValue : String(pathValue).split(".");
	const last = keys.pop();
	let current = object;
	for (const key of keys) {
		if (current == null || typeof current != "object") return object;
		current = current[key];
	}
	if (current && typeof current == "object") delete current[last];
	return object;
}

function getPrefix(threadID) {
	const config = global.TeleBot?.config || {};
	if (threadID != null) {
		const thread = global.db?.allThreadData?.find(item => String(item.threadID) === String(threadID));
		if (thread?.data?.prefix) return thread.data.prefix;
	}
	return config.prefix || "/";
}

function replaceShortcutInLang(text, prefix, commandName) {
	return String(text)
		.replace(/\{(?:p|prefix)\}/g, prefix)
		.replace(/\{(?:n|name)\}/g, commandName)
		.replace(/\{pn\}/g, `${prefix}${commandName}`);
}

function convertLangText(languageData) {
	const object = {};
	for (const sentence of languageData) {
		const separator = sentence.indexOf("=");
		if (separator === -1) continue;
		const itemKey = sentence.slice(0, separator).trim();
		const itemValue = sentence.slice(separator + 1).trim().replace(/\\n/gi, "\n");
		const head = itemKey.slice(0, itemKey.indexOf("."));
		const key = itemKey.replace(`${head}.`, "");
		if (!object[head]) object[head] = {};
		object[head][key] = itemValue;
	}
	return object;
}

const langCache = new Map();

function loadLangFile(code) {
	if (langCache.has(code)) return langCache.get(code);
	const file = path.join(__dirname, "languages", `${code}.lang`);
	const fallback = path.join(__dirname, "languages", "en.lang");
	let target = file;
	if (!fs.existsSync(target)) {
		log.warn("LANGUAGE", `Can't find "${code}.lang", using en.lang`);
		target = fallback;
	}
	const lines = fs.readFileSync(target, "utf-8").split(/\r?\n|\r/).filter(line => line && !line.trim().startsWith("#") && !line.trim().startsWith("//"));
	const data = convertLangText(lines);
	langCache.set(code, data);
	return data;
}

function getText(head, key, ...args) {
	let langObject;
	if (typeof head == "object") {
		langObject = loadLangFile(head.lang || global.TeleBot?.config?.language || "en");
		head = head.head;
	}
	else {
		langObject = loadLangFile(global.TeleBot?.config?.language || "en");
	}
	if (!langObject?.[head] || !Object.prototype.hasOwnProperty.call(langObject[head], key))
		return `Can't find text: "${head}.${key}"`;
	let text = langObject[head][key];
	for (let i = args.length - 1; i >= 0; i--)
		text = text.replace(new RegExp(`%${i + 1}`, "g"), args[i]);
	return text;
}

function getTime(arg1, arg2) {
	let timestamp;
	let format;
	if (typeof arg1 == "string") {
		format = arg1;
		timestamp = arg2;
	}
	else {
		timestamp = arg1;
		format = arg2 || "DD/MM/YYYY HH:mm:ss";
	}
	const timeZone = global.TeleBot?.config?.timeZone || "UTC";
	return moment(timestamp || Date.now()).tz(timeZone).format(format);
}

function convertTime(milliseconds, replaceSeconds = "s", replaceMinutes = "m", replaceHours = "h", replaceDays = "d", replaceMonths = "M", replaceYears = "y") {
	let time = Math.floor(milliseconds / 1000);
	const years = Math.floor(time / 31536000);
	time -= years * 31536000;
	const months = Math.floor(time / 2592000);
	time -= months * 2592000;
	const days = Math.floor(time / 86400);
	time -= days * 86400;
	const hours = Math.floor(time / 3600);
	time -= hours * 3600;
	const minutes = Math.floor(time / 60);
	const seconds = time - minutes * 60;
	return [
		years ? `${years}${replaceYears}` : "",
		months ? `${months}${replaceMonths}` : "",
		days ? `${days}${replaceDays}` : "",
		hours ? `${hours}${replaceHours}` : "",
		minutes ? `${minutes}${replaceMinutes}` : "",
		seconds ? `${seconds}${replaceSeconds}` : ""
	].filter(Boolean).join(" ") || `0${replaceSeconds}`;
}

function formatNumber(number) {
	return Number(number).toLocaleString("en-US");
}

function randomString(length = 10, possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789") {
	let result = "";
	for (let i = 0; i < length; i++)
		result += possible.charAt(crypto.randomInt(possible.length));
	return result;
}

function randomNumber(min, max) {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

function removeHomeDir(fullPath) {
	if (!fullPath) return fullPath;
	return String(fullPath).replace(process.cwd(), ".");
}

function splitPage(array, limit) {
	const allPage = [];
	for (let i = 0; i < array.length; i += limit)
		allPage.push(array.slice(i, i + limit));
	return { allPage, totalPage: allPage.length || 1 };
}

function isUrl(text) {
	return typeof text == "string" && /^(https?|tg):\/\/\S+$/i.test(text);
}

function getExtFromUrl(url = "") {
	const clean = String(url).split("?")[0].split("#")[0];
	return path.extname(clean).slice(1).toLowerCase();
}

function getExtFromMimeType(mimeType = "") {
	const map = {
		"image/jpeg": "jpg",
		"image/png": "png",
		"image/gif": "gif",
		"image/webp": "webp",
		"video/mp4": "mp4",
		"video/quicktime": "mov",
		"audio/mpeg": "mp3",
		"audio/ogg": "ogg",
		"audio/mp4": "m4a",
		"application/pdf": "pdf"
	};
	return map[mimeType] || mimeType.split("/")[1] || "bin";
}

function escapeHtml(text) {
	return String(text)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function chunkText(text, size = 4000) {
	const value = String(text);
	if (value.length <= size) return [value];
	const chunks = [];
	let rest = value;
	while (rest.length > size) {
		let cut = rest.lastIndexOf("\n", size);
		if (cut < size * 0.5) cut = rest.lastIndexOf(" ", size);
		if (cut < size * 0.5) cut = size;
		chunks.push(rest.slice(0, cut));
		rest = rest.slice(cut).trimStart();
	}
	if (rest) chunks.push(rest);
	return chunks;
}

async function getStreamFromURL(url) {
	const response = await axios.get(url, { responseType: "stream", timeout: 30000 });
	return response.data;
}

async function getBufferFromURL(url) {
	const response = await axios.get(url, { responseType: "arraybuffer", timeout: 30000 });
	return Buffer.from(response.data);
}

async function downloadFile(url, dest) {
	const buffer = await getBufferFromURL(url);
	fs.mkdirSync(path.dirname(dest), { recursive: true });
	fs.writeFileSync(dest, buffer);
	return dest;
}

function sleep(ms) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

// Legacy Telegram Markdown helpers. Dynamic content is escaped so user input
// (names, arguments) cannot break formatting; a plain-text fallback in the
// sender covers anything that still fails to parse.
function escapeMarkdown(text) {
	return String(text).replace(/([*`_[\]\\])/g, "\\$1");
}

function mdBold(text) {
	return `*${escapeMarkdown(text)}*`;
}

function mdItalic(text) {
	return `_${escapeMarkdown(text)}_`;
}

function mdCode(text) {
	return `\`${String(text).replace(/`/g, "'")}\``;
}

function mdLink(text, url) {
	return `[${escapeMarkdown(text)}](${url})`;
}

function mentionUser(userID, name) {
	return `<a href="tg://user?id=${userID}">${escapeHtml(name)}</a>`;
}

function getMentionName(user) {
	if (!user) return "Unknown";
	return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || String(user.id);
}

async function findUserId({ args = [], event, usersData } = {}) {
	const mentions = event?.mentions ? Object.keys(event.mentions) : [];
	if (event?.messageReply?.senderID) return String(event.messageReply.senderID);
	if (mentions.length) return String(mentions[0]);
	const candidate = String(args[0] || "").replace(/^@/, "");
	if (/^\d{5,}$/.test(candidate)) return candidate;
	if (!candidate) return null;
	const user = (await usersData?.getAll?.() || []).find(item =>
		item.username && String(item.username).toLowerCase() === candidate.toLowerCase()
	);
	return user ? String(user.userID) : null;
}

module.exports = {
	axios,
	colors,
	log,
	...telegramBuilders,
	fromPath: telegramFromPath,
	gradient: telegramGradient,
	loading: require("./logger/loading.js"),
	logColor: require("./logger/logColor.js"),
	createLine: log.createLine,
	inlineKeyboard,
	replyKeyboard,
	removeKeyboard: () => ({ remove_keyboard: true }),
	CustomError,
	TaskQueue,
	getType,
	isNumber,
	clone,
	getPath,
	setPath,
	unsetPath,
	getPrefix,
	getText,
	loadLangFile,
	replaceShortcutInLang,
	getTime,
	convertTime,
	formatNumber,
	randomString,
	randomNumber,
	removeHomeDir,
	splitPage,
	isUrl,
	getExtFromUrl,
	getExtFromMimeType,
	escapeHtml,
	chunkText,
	getStreamFromURL,
	getBufferFromURL,
	downloadFile,
	sleep,
	escapeMarkdown,
	mdBold,
	mdItalic,
	mdCode,
	mdLink,
	mentionUser,
	getMentionName,
	findUserId
};
