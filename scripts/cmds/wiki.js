const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

function wikiHost(langCode) {
	return ["en", "ne", "ko"].includes(langCode) ? langCode : "en";
}

async function fetchSummary(wikiLang, title) {
	const { data } = await axios.get(`https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
		headers: { "User-Agent": "TeleBot-V3/3.0 (https://github.com/yagop/node-telegram-bot-api)" },
		timeout: 20000
	});
	return data;
}

async function searchTitles(wikiLang, query) {
	const { data } = await axios.get(`https://${wikiLang}.wikipedia.org/w/api.php`, {
		params: { action: "opensearch", search: query, limit: 5, namespace: 0, format: "json" },
		headers: { "User-Agent": "TeleBot-V3/3.0" },
		timeout: 20000
	});
	return Array.isArray(data?.[1]) ? data[1] : [];
}

function formatSummary(data, getLang) {
	const title = data.title || "";
	const description = data.description ? `\n_${data.description}_\n` : "";
	const extract = String(data.extract || "").slice(0, 3000);
	const pageUrl = data.content_urls?.desktop?.page || "";
	return `🔎 *${title}*${description}\n${extract}${pageUrl ? `\n\n${getLang("wikiSource", pageUrl)}` : ""}`;
}

async function deliverSummary({ message, progressId, data, getLang }) {
	const text = formatSummary(data, getLang);
	const thumb = data.thumbnail?.source;
	if (thumb && text.length <= 1000) {
		try {
			await message.reply({ body: text, attachment: [{ type: "photo", url: thumb }] });
			if (progressId) {
				try { await message.unsend(progressId); } catch { }
			}
			return;
		}
		catch { }
	}
	if (progressId) {
		try {
			await message.edit(text, progressId);
		}
		catch {
			await message.reply(text);
		}
	}
	else {
		await message.reply(text);
	}
	if (thumb && text.length > 1000) {
		try {
			await message.reply({ attachment: [{ type: "photo", url: thumb }] });
		}
		catch { }
	}
}

module.exports = {
	config: {
		name: "wiki",
		aliases: ["wikipedia"],
		version: "1.2",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "utility"
	},

	onStart: async function ({ args, message, event, getLang, commandName, langCode }) {
		const query = args.join(" ").trim() || String(event.messageReply?.body || "").trim();
		if (!query) return message.SyntaxError();

		const wikiLang = wikiHost(langCode || "en");
		const progress = await message.reply(getLang("loading"));

		try {
			let summary = null;
			try {
				summary = await fetchSummary(wikiLang, query);
				if (summary?.type === "disambiguation") summary = null;
			}
			catch { }

			if (summary?.title && summary?.extract) {
				await deliverSummary({ message, progressId: progress?.message_id, data: summary, getLang });
				return undefined;
			}

			const titles = await searchTitles(wikiLang, query).catch(() => []);
			if (!titles.length) {
				if (progress?.message_id) {
					try {
						await message.edit(getLang("failed", query), progress.message_id);
						return undefined;
					}
					catch { }
				}
				return message.reply(getLang("failed", query));
			}

			const token = randomString(8);
			const rows = [];
			titles.forEach((candidate, i) => {
				rows.push([{ text: candidate.slice(0, 60), callback_data: `wiki:${token}:${i}` }]);
				global.TeleBot.onCallback.set(`wiki:${token}:${i}`, {
					commandName,
					author: event.senderID,
					token,
					index: i,
					titles,
					wikiLang,
					messageID: progress?.message_id
				});
			});
			try {
				await message.edit(getLang("chooseArticle"), progress.message_id, { reply_markup: inlineKeyboard(rows) });
			}
			catch {
				await message.reply(getLang("chooseArticle"), { reply_markup: inlineKeyboard(rows) });
			}
			return undefined;
		}
		catch {
			if (progress?.message_id) {
				try {
					await message.edit(getLang("failed", query), progress.message_id);
					return undefined;
				}
				catch { }
			}
			return message.reply(getLang("failed", query));
		}
	},

	onCallback: async function ({ Callback, event, message, api, getLang }) {
		const title = Callback.titles?.[Callback.index];
		if (!title) return;
		for (let i = 0; i < (Callback.titles || []).length; i++)
			global.TeleBot.onCallback.delete(`wiki:${Callback.token}:${i}`);
		let summary = null;
		try {
			summary = await fetchSummary(Callback.wikiLang, title);
		}
		catch { }
		if (!summary?.extract) return;
		const text = formatSummary(summary, getLang);
		const thumb = summary.thumbnail?.source;
		if (thumb && text.length <= 1000) {
			try {
				await message.unsend(Callback.messageID);
			}
			catch { }
			await message.reply({ body: text, attachment: [{ type: "photo", url: thumb }] }).catch(() => { });
			return;
		}
		await api.editMessageText(event.threadID, Callback.messageID ?? event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
