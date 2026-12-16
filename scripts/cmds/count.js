const { splitPage, randomString, inlineKeyboard } = require("../../utils.js");

function renderPage(pages, page, getLang) {
	let text = `${getLang("count")}\n`;
	for (const item of pages.allPage[page - 1] || []) text += `${item.stt}. ${item.name}: ${item.count}\n`;
	text += `${getLang("page", page, pages.totalPage)}\n${getLang("hint")}\n${getLang("endMessage")}`;
	return text;
}

function pageButtons(token, page, totalPage, getLang) {
	return inlineKeyboard([[
		{ text: getLang("btnPrev"), callback_data: `count:${token}:${Math.max(1, page - 1)}` },
		{ text: `${page}/${totalPage}`, callback_data: `count:${token}:${page}` },
		{ text: getLang("btnNext"), callback_data: `count:${token}:${Math.min(totalPage, page + 1)}` }
	]]);
}

function registerPageButtons(token, pages, author, commandName) {
	for (let page = 1; page <= pages.totalPage; page++) {
		global.TeleBot.onCallback.set(`count:${token}:${page}`, {
			commandName,
			author,
			token,
			page,
			splitPage: pages
		});
	}
}

module.exports = {
	config: {
		name: "count",
		aliases: ["cnt", "msgcount", "messagecount"],
		version: "1.3",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "admin",
	},


	onStart: async function ({ args, threadsData, message, event, commandName, getLang }) {
		const { threadID, senderID } = event;
		const thread = await threadsData.get(threadID);
		const entries = (thread.members || [])
			.map(member => ({ name: member.name || member.userID, count: Number(member.count || 0), uid: String(member.userID) }))
			.sort((a, b) => b.count - a.count)
			.map((item, index) => ({ ...item, stt: index + 1 }));

		if (args[0]?.toLowerCase() == "all") {
			const page = Number.parseInt(args[1], 10) || 1;
			const pages = splitPage(entries.filter(item => item.count > 0), 30);
			if (page < 1 || page > pages.totalPage) return message.reply(getLang("invalidPage"));
			const token = randomString(8);
			const text = renderPage(pages, page, getLang);
			const sent = await message.reply(text, { reply_markup: pageButtons(token, page, pages.totalPage, getLang) });
			if (sent?.message_id) {
				registerPageButtons(token, pages, senderID, commandName);
				global.TeleBot.onReply.set(sent.message_id, {
					commandName,
					messageID: sent.message_id,
					author: senderID,
					splitPage: pages,
					token
				});
			}
			return sent;
		}

		if (Object.keys(event.mentions || {}).length) {
			let text = "";
			for (const id of Object.keys(event.mentions)) {
				const found = entries.find(item => item.uid === String(id));
				if (found) text += `${getLang("result", found.name, found.stt, found.count)}\n`;
			}
			return message.reply(text.trim() || getLang("invalidPage"));
		}

		const mine = entries.find(item => item.uid === String(senderID));
		return message.reply(getLang("yourResult", mine?.stt || "-", mine?.count || 0));
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		// Verification: only the user who opened the list may paginate it.
		if (String(event.senderID) !== String(Callback.author)) return;
		const pages = Callback.splitPage;
		const page = Number(Callback.page || 1);
		if (!pages || page < 1 || page > pages.totalPage) return;
		const text = renderPage(pages, page, getLang);
		await api.editMessageText(event.threadID, event.messageID, text, {
			reply_markup: pageButtons(Callback.token, page, pages.totalPage, getLang)
		}).catch(() => { });
	},

	onReply: async function ({ message, event, Reply, commandName, getLang }) {
		if (String(event.senderID) !== String(Reply.author)) return;
		const page = Number.parseInt(String(event.body || "").trim(), 10);
		const pages = Reply.splitPage;
		if (Number.isNaN(page) || page < 1 || page > pages.totalPage)
			return message.reply(getLang("invalidPage"));
		const token = Reply.token || randomString(8);
		const text = renderPage(pages, page, getLang);
		const sent = await message.reply(text, { reply_markup: pageButtons(token, page, pages.totalPage, getLang) });
		try {
			await message.unsend(Reply.messageID);
		}
		catch { }
		if (sent?.message_id) {
			registerPageButtons(token, pages, event.senderID, commandName);
			global.TeleBot.onReply.set(sent.message_id, {
				commandName,
				messageID: sent.message_id,
				author: event.senderID,
				splitPage: pages,
				token
			});
		}
		return sent;
	}
};
