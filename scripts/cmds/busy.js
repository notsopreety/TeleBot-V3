const { inlineKeyboard, randomString } = require("../../utils.js");

function isBusy(value) {
	return value !== undefined && value !== false && value !== null;
}

function stateText(getLang, busy) {
	if (!isBusy(busy)) return getLang("turnedOff");
	return busy ? getLang("turnedOnWithReason", busy) : getLang("turnedOnWithoutReason");
}

function menuKeyboard(token, getLang, busy) {
	const row = [{ text: getLang("btnOn"), callback_data: `busy:${token}:on` }];
	if (isBusy(busy)) row.push({ text: getLang("btnOff"), callback_data: `busy:${token}:off` });
	return inlineKeyboard([row]);
}

function registerCallbacks(event, token, messageID) {
	for (const value of [true, false]) {
		global.TeleBot.onCallback.set(`busy:${token}:${value ? "on" : "off"}`, {
			commandName: "busy",
			author: event.senderID,
			token,
			value,
			threadID: String(event.threadID),
			messageID
		});
	}
}

module.exports = {
	config: {
		name: "busy",
		aliases: ["setbusy", "busymode", "away"],
		version: "1.6",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "admin",
	},


	onStart: async function ({ args, message, event, getLang, usersData }) {
		const { senderID } = event;
		if (!args.length) {
			const user = await usersData.get(senderID);
			const busy = user?.data?.busy;
			const token = randomString(8);
			const sent = await message.reply(stateText(getLang, busy), { reply_markup: menuKeyboard(token, getLang, busy) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id);
			return sent;
		}
		if (args[0] == "off") {
			const user = await usersData.get(senderID);
			const data = { ...(user.data || {}) };
			delete data.busy;
			await usersData.set(senderID, data, "data");
			return message.reply(getLang("turnedOff"));
		}
		const reason = args.join(" ").trim();
		await usersData.set(senderID, reason, "data.busy");
		return message.reply(reason ? getLang("turnedOnWithReason", reason) : getLang("turnedOnWithoutReason"));
	},

	onCallback: async function ({ Callback, event, api, usersData, getLang }) {
		const user = await usersData.get(event.senderID);
		const data = { ...(user?.data || {}) };
		if (Callback.value) data.busy = "";
		else delete data.busy;
		await usersData.set(event.senderID, data, "data");
		await api.editMessageText(Callback.threadID || event.threadID, Callback.messageID ?? event.messageID, stateText(getLang, data.busy), {
			reply_markup: menuKeyboard(Callback.token, getLang, data.busy)
		}).catch(() => { });
	},

	onChat: async function ({ event, message, getLang }) {
		const mentions = event.mentions || {};
		if (!Object.keys(mentions).length) return;
		for (const userID of Object.keys(mentions)) {
			if (String(userID) === String(event.senderID)) continue;
			const user = global.db.allUserData.find(item => String(item.userID) === String(userID));
			const reasonBusy = user?.data?.busy;
			if (reasonBusy !== undefined && reasonBusy !== false) {
				const display = String(mentions[userID]).replace(/^@/, "");
				return message.reply(reasonBusy ? getLang("alreadyOnWithReason", display, reasonBusy) : getLang("alreadyOn", display));
			}
		}
		return undefined;
	}
};
