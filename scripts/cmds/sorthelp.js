const { randomString, inlineKeyboard } = require("../../utils.js");

function menuKeyboard(token, getLang, sortByCategory) {
	return inlineKeyboard([[{
		text: getLang(sortByCategory ? "btnCategory" : "btnName"),
		callback_data: `sorthelp:${token}:toggle`
	}]]);
}

module.exports = {
	config: {
		name: "sorthelp",
		version: "1.1",
		author: "TeleBot-V3",
		countDown: 10,
		role: 2,
		category: "config"
	},

	onStart: async function ({ message, event, args = [], threadsData, getLang }) {
		const thread = await threadsData.get(event.threadID);
		const sortByCategory = thread.data?.sorthelp === true;
		const flags = (args || []).map(arg => String(arg).toLowerCase());
		let mode = null;
		if (flags.some(flag => ["-c", "--category", "category"].includes(flag))) mode = true;
		else if (flags.some(flag => ["-n", "--name", "name"].includes(flag))) mode = false;
		else if (flags.some(flag => ["-f", "--force"].includes(flag))) mode = !sortByCategory;
		if (mode !== null) {
			await threadsData.set(event.threadID, mode, "data.sorthelp");
			return message.reply(getLang(mode ? "updatedCategory" : "updatedName"));
		}
		const current = sortByCategory ? getLang("btnCategory") : getLang("btnName");
		const token = randomString(8);

		const sent = await message.reply(getLang("chooseMethod", current), {
			reply_markup: menuKeyboard(token, getLang, sortByCategory)
		});
		if (sent?.message_id) {
			global.TeleBot.onCallback.set(`sorthelp:${token}:toggle`, {
				commandName: "sorthelp",
				author: event.senderID,
				token,
				threadID: String(event.threadID),
				messageID: sent.message_id
			});
		}
		return sent;
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		const threadID = Callback.threadID || event.threadID;
		const thread = await threadsData.get(threadID);
		const mode = !(thread.data?.sorthelp === true);
		await threadsData.set(threadID, mode, "data.sorthelp");
		const text = getLang("chooseMethod", getLang(mode ? "btnCategory" : "btnName"));
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, text, {
			reply_markup: menuKeyboard(Callback.token, getLang, mode)
		}).catch(() => { });
	}
};
