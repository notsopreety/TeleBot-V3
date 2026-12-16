const axios = require("axios");
const { formatNumber } = require("../../utils.js");

function expToLevel(exp, deltaNext) {
	return Math.floor((1 + Math.sqrt(1 + 8 * Number(exp || 0) / deltaNext)) / 2);
}

function levelToExp(level, deltaNext) {
	return Math.floor(((level ** 2 - level) * deltaNext) / 2);
}

function progressBar(percent) {
	const filled = Math.max(0, Math.min(12, Math.round(percent * 12)));
	return "█".repeat(filled) + "░".repeat(12 - filled);
}

function escapeXml(text) {
	return String(text || "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

function isUrlString(value) {
	return typeof value == "string" && /^https?:\/\//i.test(value);
}

function safeColor(value, fallback) {
	if (typeof value != "string") return fallback;
	if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return value;
	if (/^rgba?\([\d\s,%.]+\)$/.test(value)) return value;
	if (/^[a-zA-Z]+$/.test(value)) return value;
	return fallback;
}

const WIDTH = 2000;
const HEIGHT = 500;
const DEFAULT_CARD = {
	main_color: "#474747",
	sub_color: "rgba(255, 255, 255, 0.5)",
	alpha_subcard: 0.9,
	exp_color: "#e1e1e1",
	expNextLevel_color: "#3f3f3f",
	text_color: "#000000"
};
const FONT = "'Be Vietnam Pro','DejaVu Sans',sans-serif";

let gradientSeq = 0;

function paintFor(value, direction = "h", fallback = "#ffffff") {
	if (Array.isArray(value) && value.length) {
		const id = `grad${gradientSeq++}`;
		const stops = value.map((color, index) => {
			const offset = value.length == 1 ? "0" : (index / (value.length - 1)).toFixed(3);
			return `<stop offset="${offset}" stop-color="${escapeXml(safeColor(color, fallback))}"/>`;
		}).join("");
		const coords = direction == "v" ? `x1="0" y1="1" x2="0" y2="0"` : `x1="0" y1="0" x2="1" y2="0"`;
		return { fill: `url(#${id})`, def: `<linearGradient id="${id}" ${coords}>${stops}</linearGradient>` };
	}
	return { fill: safeColor(value, fallback), def: "" };
}

function fitFontSize(text, fitWidth, cap) {
	let size = cap;
	while (size > 8 && String(text).length * size * 0.62 > fitWidth) size -= 1;
	return size;
}

async function circleAvatar(sharp, avatarBuffer) {
	const mask = Buffer.from(`<svg width="300" height="300" xmlns="http://www.w3.org/2000/svg"><circle cx="150" cy="150" r="150" fill="white"/></svg>`);
	return sharp(avatarBuffer)
		.resize(300, 300, { fit: "cover" })
		.composite([{ input: mask, blend: "dest-in" }])
		.png()
		.toBuffer();
}

async function makeCardBuffer({ sharp, name, level, exp, expNext, rankText, cfg, avatarBuffer }) {
	gradientSeq = 0;
	const defs = [];
	const take = (paint) => { if (paint.def) defs.push(paint.def); return paint.fill; };

	const mainIsImage = isUrlString(cfg.main_color);
	const mainPaint = mainIsImage ? { fill: "#474747", def: "" } : paintFor(cfg.main_color, "h", DEFAULT_CARD.main_color);
	const subPaint = isUrlString(cfg.sub_color) ? { fill: "rgba(255,255,255,0.5)", def: "" } : paintFor(cfg.sub_color, "v", DEFAULT_CARD.sub_color);
	const expPaint = isUrlString(cfg.exp_color) ? { fill: DEFAULT_CARD.exp_color, def: "" } : paintFor(cfg.exp_color, "h", DEFAULT_CARD.exp_color);
	const expBarPaint = isUrlString(cfg.expNextLevel_color) ? { fill: DEFAULT_CARD.expNextLevel_color, def: "" } : paintFor(cfg.expNextLevel_color, "h", DEFAULT_CARD.expNextLevel_color);
	const linePaint = cfg.line_color && !isUrlString(cfg.line_color) ? paintFor(cfg.line_color, "h", "#000000") : null;
	const textFill = (specific) => take(paintFor(specific || cfg.text_color, "v", DEFAULT_CARD.text_color));

	const alpha = Math.max(0, Math.min(1, parseFloat(cfg.alpha_subcard ?? 0.9) || 0));
	const percent = expNext > 0 ? Math.max(0, Math.min(1, exp / expNext)) : 0;
	const initials = String(name || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || "").join("") || "?";

	const mainFill = take(mainPaint);
	const subFill = take(subPaint);
	const expFill = take(expPaint);
	const expBarFill = take(expBarPaint);
	const lineFill = linePaint ? take(linePaint) : mainFill;
	const nameFill = textFill(cfg.name_color);
	const levelFill = textFill(cfg.level_color);
	const rankFill = textFill(cfg.rank_color);
	const expTextFill = textFill(cfg.exp_text_color);

	const clipAttr = linePaint ? "" : ` clip-path="url(#subClip)"`;
	const levelText = `Lv ${level}`;
	const expText = `Exp ${exp}/${expNext}`;

	const svg = `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    ${defs.join("\n    ")}
    <clipPath id="subClip"><rect x="60" y="60" width="1880" height="380" rx="20"/></clipPath>
    <clipPath id="barClip"><rect x="530" y="335" width="810" height="60" rx="30"/></clipPath>
  </defs>
  ${mainIsImage ? "" : `<rect width="${WIDTH}" height="${HEIGHT}" rx="30" fill="${mainFill}"/>`}
  <rect x="60" y="60" width="1880" height="380" rx="20" fill="${subFill}" fill-opacity="${alpha}"/>
  <g${clipAttr}>
    <rect x="400" y="245" width="1160" height="10" fill="${lineFill}"/>
    <line x1="1770" y1="0" x2="1350" y2="500" stroke="${lineFill}" stroke-width="10"/>
  </g>
  ${mainIsImage ? "" : `<circle cx="250" cy="250" r="160" fill="${mainFill}"/>`}
  <circle cx="250" cy="250" r="150" fill="${subFill}"/>
  <text x="250" y="272" text-anchor="middle" font-family="${FONT}" font-size="84" font-weight="700" fill="${textFill(cfg.text_color)}">${escapeXml(initials)}</text>
  <rect x="530" y="335" width="810" height="60" rx="30" fill="${expBarFill}"/>
  <g clip-path="url(#barClip)"><rect x="530" y="335" width="${Math.round(810 * percent)}" height="60" fill="${expFill}"/></g>
  <text x="1880" y="380" text-anchor="end" font-family="${FONT}" font-weight="700" font-size="${fitFontSize(rankText, 368, 80)}" fill="${rankFill}">${escapeXml(rankText)}</text>
  <text x="1880" y="160" text-anchor="end" font-family="${FONT}" font-weight="700" font-size="${fitFontSize(levelText, 196, 65)}" fill="${levelFill}">${escapeXml(levelText)}</text>
  <text x="950" y="200" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${fitFontSize(name, 1042, 80)}" fill="${nameFill}">${escapeXml(name)}</text>
  <text x="950" y="307" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${fitFontSize(expText, 980, 40)}" fill="${expTextFill}">${escapeXml(expText)}</text>
</svg>`;

	let pipeline = sharp(Buffer.from(svg));
	if (mainIsImage) {
		const response = await axios.get(cfg.main_color, { responseType: "arraybuffer", timeout: 15000 });
		const mask = Buffer.from(`<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg"><rect width="${WIDTH}" height="${HEIGHT}" rx="30" fill="white"/></svg>`);
		const base = await sharp(Buffer.from(response.data))
			.resize(WIDTH, HEIGHT, { fit: "cover" })
			.composite([{ input: mask, blend: "dest-in" }])
			.png()
			.toBuffer();
		const cardPng = await pipeline.png().toBuffer();
		pipeline = sharp(base).composite([{ input: cardPng }]);
	}
	if (avatarBuffer) {
		const circled = await circleAvatar(sharp, avatarBuffer);
		pipeline = pipeline.composite([{ input: circled, top: 100, left: 100 }]);
	}
	return pipeline.png().toBuffer();
}

async function buildCardForUser({ userId, usersData, threadsData, threadID, deltaNext, api }) {
	const sharp = require("sharp");
	const user = await usersData.get(userId);
	const exp = Number(user.exp || 0);
	const level = expToLevel(exp, deltaNext);
	const currentExp = exp - levelToExp(level, deltaNext);
	const nextExp = Math.max(1, levelToExp(level + 1, deltaNext) - levelToExp(level, deltaNext));
	const allUsers = await usersData.getAll();
	const sorted = [...allUsers].sort((a, b) => Number(b.exp || 0) - Number(a.exp || 0));
	const rankIndex = sorted.findIndex(item => String(item.userID) === String(userId));
	const rankText = rankIndex >= 0 ? `#${rankIndex + 1}/${sorted.length}` : `#?/${sorted.length}`;
	const custom = (await threadsData.get(threadID, "data.customRankCard", {}).catch(() => ({}))) || {};
	const cfg = { ...DEFAULT_CARD, ...custom };

	let avatarBuffer = null;
	try {
		const avatarUrl = await api.getUserAvatarUrl(userId);
		if (avatarUrl) {
			const response = await axios.get(avatarUrl, { responseType: "arraybuffer", timeout: 8000 });
			avatarBuffer = Buffer.from(response.data);
		}
	}
	catch { }

	const buffer = await makeCardBuffer({
		sharp,
		name: user.name || String(userId),
		level,
		exp: currentExp,
		expNext: nextExp,
		rankText,
		cfg,
		avatarBuffer
	});
	return buffer;
}

module.exports = {
	config: {
		name: "rank",
		aliases: ["level", "myrank"],
		version: "1.7",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "rank",
		envConfig: {
			deltaNext: 5
		}
	},


	helpers: { expToLevel, levelToExp, progressBar },

	onLoad: async function () {
		global.client.makeRankCard = async function (userID, usersData, threadsData, threadID, deltaNext = 5, apiArg) {
			return buildCardForUser({
				userId: userID,
				usersData,
				threadsData,
				threadID,
				deltaNext: Number(deltaNext || 5),
				api: apiArg || global.TeleBot.api
			});
		};
	},

	onStart: async function ({ message, event, usersData, threadsData, envCommands, commandName, getLang, api }) {
		const deltaNext = Number(envCommands[commandName]?.deltaNext || 5);
		let targets = [String(event.senderID)];
		if (event.messageReply?.senderID) targets = [String(event.messageReply.senderID)];
		else if (Object.keys(event.mentions || {}).length) targets = Object.keys(event.mentions).map(String);

		const buffers = [];
		const textLines = [];
		for (const targetID of targets) {
			try {
				const buffer = await buildCardForUser({
					userId: targetID,
					usersData,
					threadsData,
					threadID: event.threadID,
					deltaNext,
					api
				});
				buffers.push({ type: "photo", buffer, filename: `rank-${targetID}.png` });
			}
			catch { }
			// Text version kept as fallback data.
			try {
				const user = await usersData.get(targetID);
				const exp = Number(user.exp || 0);
				const level = expToLevel(exp, deltaNext);
				const currentExp = exp - levelToExp(level, deltaNext);
				const nextExp = Math.max(1, levelToExp(level + 1, deltaNext) - levelToExp(level, deltaNext));
				const allUsers = await usersData.getAll();
				const sorted = [...allUsers].sort((a, b) => Number(b.exp || 0) - Number(a.exp || 0));
				const rankIndex = sorted.findIndex(item => String(item.userID) === String(targetID));
				textLines.push(getLang(
					"rankCard",
					user.name || targetID,
					level,
					formatNumber(currentExp),
					formatNumber(nextExp),
					rankIndex >= 0 ? `#${rankIndex + 1}/${sorted.length}` : `#?/${sorted.length}`,
					progressBar(currentExp / nextExp)
				));
			}
			catch { }
		}

		if (buffers.length)
			return message.reply({ attachment: buffers });
		return message.reply(textLines.join("\n\n") || "No rank data.");
	},

	onChat: async function ({ usersData, event }) {
		if (!event.senderID) return;
		try {
			const user = await usersData.get(event.senderID);
			await usersData.set(event.senderID, { exp: Number(user.exp || 0) + 1 });
		}
		catch { }
	}
};
