const moment = require("moment-timezone");
const axios = require("axios");
const cheerio = require("cheerio");
const https = require("https");
const { inlineKeyboard, randomString } = require("../../utils.js");
const agent = new https.Agent({
	rejectUnauthorized: false
});

const moonImages = [
	"https://i.ibb.co/9shyYH1/moon-0.png",
	"https://i.ibb.co/vBXLL37/moon-1.png",
	"https://i.ibb.co/0QCKK9D/moon-2.png",
	"https://i.ibb.co/Dp62X2j/moon-3.png",
	"https://i.ibb.co/xFKCtfd/moon-4.png",
	"https://i.ibb.co/m4L533L/moon-5.png",
	"https://i.ibb.co/VmshdMN/moon-6.png",
	"https://i.ibb.co/4N7R2B2/moon-7.png",
	"https://i.ibb.co/C2k4YB8/moon-8.png",
	"https://i.ibb.co/F62wHxP/moon-9.png",
	"https://i.ibb.co/Gv6R1mk/moon-10.png",
	"https://i.ibb.co/0ZYY7Kk/moon-11.png",
	"https://i.ibb.co/KqXC5F5/moon-12.png",
	"https://i.ibb.co/BGtLpRJ/moon-13.png",
	"https://i.ibb.co/jDn7pPx/moon-14.png",
	"https://i.ibb.co/kykn60t/moon-15.png",
	"https://i.ibb.co/qD4LFLs/moon-16.png",
	"https://i.ibb.co/qJm9gcQ/moon-17.png",
	"https://i.ibb.co/yYFYZx9/moon-18.png",
	"https://i.ibb.co/8bc7vpZ/moon-19.png",
	"https://i.ibb.co/jHG7DKs/moon-20.png",
	"https://i.ibb.co/5WD18Rn/moon-21.png",
	"https://i.ibb.co/3Y06yHM/moon-22.png",
	"https://i.ibb.co/4T8Zdfy/moon-23.png",
	"https://i.ibb.co/n1CJyP4/moon-24.png",
	"https://i.ibb.co/zFwJRqz/moon-25.png",
	"https://i.ibb.co/gVBmMCW/moon-26.png",
	"https://i.ibb.co/hRY89Hn/moon-27.png",
	"https://i.ibb.co/7C13s7Z/moon-28.png",
	"https://i.ibb.co/2hDTwB4/moon-29.png",
	"https://i.ibb.co/Rgj9vpj/moon-30.png",
	"https://i.ibb.co/s5z0w9R/moon-31.png"
];

function checkDate(date) {
	const [day0, month0, year0] = (date || "").split('/');
	const day = (day0 || "").length == 1 ? "0" + day0 : day0;
	const month = (month0 || "").length == 1 ? "0" + month0 : month0;
	const year = year0 || "";
	const newDateFormat = year + "/" + month + "/" + day;
	return moment(newDateFormat, 'YYYY/MM/DD', true).isValid() ? newDateFormat : false;
}

async function sendMoonImage({ message, dateText, customCaption, getLang }) {
	const date = checkDate(dateText);
	if (!date)
		return message.reply(getLang("invalidDateFormat"));
	const linkCrawl = `https://lunaf.com/lunar-calendar/${date}`;

	let html;
	try {
		html = await axios.get(linkCrawl, { httpsAgent: agent, timeout: 20000 });
	}
	catch {
		return message.reply(getLang("error", dateText));
	}

	try {
		const $ = cheerio.load(html.data);
		const href = $("figure img").attr("data-ezsrcset") || "";
		const number = href.match(/phase-(\d+)\.png/)?.[1];
		const imgSrc = moonImages[Number(number)];
		if (!imgSrc) throw new Error("Moon phase image not found");

		let msg = getLang("caption", dateText)
			+ `\n- ${$($('h3').get()[0]).text().trim()}`
			+ `\n- ${$("#phimg > small").text().trim()}`
			+ `\n- ${linkCrawl}`
			+ `\n- https://lunaf.com/img/moon/h-phase-${number}.png`;
		// Goat composites the custom caption onto a canvas poster;
		// on Telegram the text rides along in the photo caption instead.
		if (customCaption) msg += `\n\n${customCaption}`;

		return message.reply({
			body: msg,
			attachment: [{ type: "photo", url: imgSrc }]
		});
	}
	catch {
		return message.reply(getLang("error", dateText));
	}
}

module.exports = {
	config: {
		name: "moon",
		aliases: ["moonphase", "moonimage"],
		version: "1.4",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "image",
	},


	onStart: async function ({ args, message, event, getLang, commandName }) {
		if (!args.length) {
			const token = randomString(8);
			const choices = [["today", 0], ["yesterday", -1], ["tomorrow", 1]];
			const sent = await message.reply(getLang("menuTitle"), {
				reply_markup: inlineKeyboard([choices.map(([action]) => ({
					text: getLang(`btn_${action}`),
					callback_data: `moon:${token}:${action}`
				}))])
			});
			const messageID = sent?.message_id ?? sent?.messageID;
			if (messageID) {
				for (const [action, offset] of choices) {
					global.TeleBot.onCallback.set(`moon:${token}:${action}`, {
						commandName,
						author: event.senderID,
						token,
						offset,
						messageID
					});
				}
			}
			return sent;
		}
		return sendMoonImage({
			message,
			dateText: args[0],
			customCaption: args.slice(1).join(" ").trim(),
			getLang
		});
	},

	onCallback: async function ({ Callback, message, getLang }) {
		const timeZone = global.TeleBot?.config?.timeZone || "UTC";
		const dateText = moment().tz(timeZone).add(Callback.offset || 0, "days").format("DD/MM/YYYY");
		return sendMoonImage({ message, dateText, customCaption: "", getLang });
	}
};
