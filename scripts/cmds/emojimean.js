const axios = require("axios");
const cheerio = require("cheerio");
const { sleep, inlineKeyboard } = require("../../utils.js");

const langsSupported = [
	"sq", "ar", "az", "bn", "bs", "bg", "my", "zh-hans",
	"zh-hant", "hr", "cs", "da", "nl", "en", "et", "fil",
	"fi", "fr", "ka", "de", "el", "he", "hi", "hu", "id",
	"it", "ja", "kk", "ko", "lv", "lt", "ms", "nb", "fa",
	"pl", "pt", "ro", "ru", "sr", "sk", "sl", "es", "sv",
	"th", "tr", "uk", "vi"
];

module.exports = {
	config: {
		name: "emojimean",
		aliases: ["em", "emojimeaning", "emojidef"],
		version: "1.4",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "utility",
	},


	onStart: async function ({ args, message, event, threadsData, getLang, commandName }) {
		const emoji = args[0];
		if (!emoji)
			return message.reply(getLang("missingEmoji"));

		let myLang = (await threadsData.get(event.threadID, "data.lang").catch(() => null)) || global.TeleBot.config.language;
		myLang = langsSupported.includes(myLang) ? myLang : "en";

		let getMeaning;
		try {
			getMeaning = await getEmojiMeaning(emoji, myLang);
		}
		catch (error) {
			if (error.response && error.response.status == 429) {
				let tryNumber = 0;
				while (tryNumber < 3) {
					try {
						getMeaning = await getEmojiMeaning(emoji, myLang);
						break;
					}
					catch {
						tryNumber++;
						await sleep(1000);
					}
				}
				if (tryNumber == 3)
					return message.reply(getLang("manyRequest"));
			}
			else {
				return message.reply(`❌ ${error.message}`);
			}
		}
		if (!getMeaning)
			return message.reply(getLang("manyRequest"));

		const { meaning, moreMeaning, wikiText, meaningOfWikipedia, shortcode, images, source, title } = getMeaning;

		// Clean sectioned layout: text first (no caption limit issues),
		// then the platform images as a media group below it.
		const sections = [`${emoji} *${title || emoji}*`];
		if (meaning) sections.push(`${getLang("sectFirst")}\n${meaning}`);
		if (moreMeaning) sections.push(`${getLang("sectMore")}\n${moreMeaning}`);
		if (wikiText) sections.push(getLang("wikiHint", wikiText));
		sections.push(getLang("shortcodeLine", shortcode || getLang("notHave")));
		sections.push(getLang("sourceLine", source));
		const sourceButton = source ? inlineKeyboard([[{ text: getLang("btnSource"), url: source }]]) : undefined;
		const sent = await message.reply(sections.join("\n\n"), { reply_markup: sourceButton });

		if (wikiText && sent?.message_id) {
			global.TeleBot.onReaction.set(sent.message_id, {
				commandName,
				author: event.senderID,
				messageID: sent.message_id,
				emoji,
				meaningOfWikipedia
			});
		}

		const seenPlatforms = new Set();
		const attachment = (images || [])
			.filter(item => {
				const key = String(item.platform || item.url).toLowerCase();
				if (seenPlatforms.has(key)) return false;
				seenPlatforms.add(key);
				return true;
			})
			.slice(0, 6)
			.map(item => ({ type: "photo", url: item.url }));
		if (attachment.length) {
			try {
				await message.send({ attachment });
			}
			catch { }
		}
		return sent;
	},

	onReaction: async function ({ event, Reaction, message, getLang }) {
		if (String(Reaction.author) !== String(event.senderID))
			return;
		return message.reply(getLang("meanOfWikipedia", Reaction.emoji, Reaction.meaningOfWikipedia));
	}
};

async function getEmojiMeaning(emoji, lang) {
	const url = `https://www.emojiall.com/${lang}/emoji/${encodeURI(emoji)}`;
	const urlImages = `https://www.emojiall.com/${lang}/image/${encodeURI(emoji)}`;
	const headers = { "User-Agent": "Mozilla/5.0" };

	const { data } = await axios.get(url, { headers, timeout: 20000 });
	const { data: dataImages } = await axios.get(urlImages, { headers, timeout: 20000 });

	const $ = cheerio.load(data);

	const cleanText = (text) => String(text || "")
		.replace(/\s+/g, " ")
		.trim()
		.split("🔸")
		.map(part => part.trim())
		.filter(Boolean)
		.join("\n");

	const pageTitle = $("title").text().replace(/\s+/g, " ").trim();
	const title = pageTitle.replace(/^"[^"]*"\s*/, "").split(" — ")[0].split(" Emoji Symbol")[0].trim() || pageTitle;

	const getElMeaning = $(".emoji_card_list.pages > div.emoji_card_content.px-4.py-3");
	const meaning = cleanText(getElMeaning.eq(0).text());
	const moreMeaning = cleanText(getElMeaning.eq(1).text());

	const getEl1 = $(".emoji_card_list.pages > .emoji_card_list.border_top > .emoji_card_content.pointer");
	const getWikiText = getEl1.text().replace(/\s+/g, " ").trim();
	let wikiText;
	if (getWikiText)
		wikiText = getWikiText.split(":").find(item => item.includes(emoji))?.trim();

	const getEl2 = $(".emoji_card_list.border_top > div.emoji_card_content.border_top.small > div.category_all_list");
	const meaningOfWikipedia = cleanText(getEl2.text());

	const getEl3 = $("table.table.table-hover.top_no_border").eq(0);
	const getEl4 = getEl3.find("tr").has(`sup > a[href='/${lang}/help-shortcode']`);
	let shortcode = getEl4.text().match(/(:.*:)/)?.[1];
	if (!shortcode) {
		const pageText = $("body").text().replace(/\s+/g, " ");
		shortcode = pageText.match(/Copy Shortcode:\s*(:[a-z0-9_+\-]+:)/i)?.[1];
	}

	const $images = cheerio.load(dataImages);
	const arr = [];
	$images(".emoji_card_content").find('img[loading="lazy"]').each((i, el) => {
		const content = $images(el).parent().find("p[class='capitalize'] > a[class='text_blue']").eq(1).text().trim();
		const href = $images(el).attr("data-src") || $images(el).attr("src");
		if (!href) return;
		arr.push({
			url: href.startsWith("http") ? href : `https://www.emojiall.com${href.startsWith("/") ? "" : "/"}${href}`,
			platform: content
		});
	});

	return {
		title,
		meaning,
		moreMeaning,
		wikiText: wikiText || null,
		meaningOfWikipedia: meaningOfWikipedia || null,
		shortcode,
		images: arr,
		source: url
	};
}
