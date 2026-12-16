const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

const LANG_BUTTONS = [["en", "English"], ["ne", "नेपाली"], ["ko", "한국어"]];

async function translateText(text, langCode) {
	const response = await axios.get("https://translate.googleapis.com/translate_a/single", {
		params: { client: "gtx", sl: "auto", tl: langCode, dt: "t", q: text },
		timeout: 15000
	});
	return {
		text: (response.data?.[0] || []).map(part => part[0] || "").join(""),
		detected: response.data?.[2] || "auto"
	};
}

function resultText(detected, target, translated) {
	return `🌐 ${detected} → ${target}\n\n${translated}`;
}

function langButtons(token) {
	return inlineKeyboard([LANG_BUTTONS.map(([code, label]) => ({
		text: label,
		callback_data: `translate:${token}:${code}`
	}))]);
}

module.exports = {
	config: {
		name: "translate",
		aliases: ["trans", "translator", "tr"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "utility"
	},

	onStart: async function ({ message, event, args, getLang, commandName, api }) {
		const replyText = event.messageReply?.body || "";
		let target = "en";
		let text = "";
		const first = String(args[0] || "");

		if (first.startsWith("-") && first.length > 1) {
			target = first.slice(1).toLowerCase();
			if (!/^[a-z]{2}(-[a-z]{2})?$/i.test(target))
				return message.reply(getLang("invalidLang", target));
			text = args.slice(1).join(" ") || replyText;
		}
		else if (replyText) {
			target = /^[a-z]{2}(-[a-z]{2})?$/i.test(first) ? first.toLowerCase() : "en";
			text = replyText;
		}
		else if (args.length >= 2 && /^[a-z]{2}(-[a-z]{2})?$/i.test(first)) {
			target = first.toLowerCase();
			text = args.slice(1).join(" ");
		}
		else {
			text = args.join(" ");
		}

		if (!text.trim()) return message.SyntaxError();

		const progress = await message.reply(getLang("loading"));
		try {
			const { text: translated, detected } = await translateText(text, target);
			if (!translated) throw new Error("Empty translation");

			const token = randomString(8);
			for (const [code] of LANG_BUTTONS) {
				global.TeleBot.onCallback.set(`translate:${token}:${code}`, {
					commandName,
					author: event.senderID,
					token,
					target: code,
					sourceText: text
				});
			}
			const sentText = resultText(detected, target, translated);
			try {
				await api.editMessageText(event.threadID, progress.message_id, sentText, { reply_markup: langButtons(token) });
			}
			catch {
				await message.reply(sentText, { reply_markup: langButtons(token) }).catch(() => { });
				try { await message.unsend(progress.message_id); } catch { }
			}
			return progress;
		}
		catch {
			try {
				await message.edit(getLang("failed"), progress.message_id);
			}
			catch { }
			return undefined;
		}
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		try {
			const { text: translated, detected } = await translateText(Callback.sourceText, Callback.target);
			if (!translated) throw new Error("Empty translation");
			await api.editMessageText(
				event.threadID,
				event.messageID,
				resultText(detected, Callback.target, translated),
				{ reply_markup: langButtons(Callback.token) }
			).catch(() => { });
		}
		catch {
			await api.answerCallbackQuery(event.callbackQueryID, getLang("failed")).catch(() => { });
		}
	}
};
