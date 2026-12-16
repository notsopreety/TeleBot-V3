const { inlineKeyboard, randomString } = require("../../utils.js");

function viewText(getLang, settings) {
	return getLang("view", getLang(settings.avt ? "stateOn" : "stateOff"), getLang(settings.name ? "stateOn" : "stateOff"));
}

function menuKeyboard(token, getLang, settings = {}) {
	return inlineKeyboard([
		[{ text: getLang(settings.avt ? "btnPhotoOn" : "btnPhotoOff"), callback_data: `antichangeinfobox:${token}:toggle:avt` }],
		[{ text: getLang(settings.name ? "btnNameOn" : "btnNameOff"), callback_data: `antichangeinfobox:${token}:toggle:name` }]
	]);
}

function registerCallbacks(event, token, messageID) {
	for (const target of ["avt", "name"]) {
		global.TeleBot.onCallback.set(`antichangeinfobox:${token}:toggle:${target}`, {
			commandName: "antichangeinfobox",
			author: event.senderID,
			token,
			target,
			threadID: String(event.threadID),
			messageID
		});
	}
}

async function applySetting(threadsData, threadID, target, value) {
	const settings = { ...(await threadsData.get(threadID, "data.antiChangeInfoBox", {})) };
	if (value) {
		const thread = await threadsData.get(threadID);
		settings[target] = target == "name" ? thread.threadName : thread.imageSrc || null;
	}
	else {
		delete settings[target];
	}
	await threadsData.set(threadID, settings, "data.antiChangeInfoBox");
	return settings;
}

module.exports = {
	config: {
		name: "antichangeinfobox",
		aliases: ["antichangeinfo", "antiinfobox", "acib"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "admin",
	},


	onStart: async function ({ args, message, event, threadsData, getLang }) {
		const { threadID } = event;
		const settings = { ...(await threadsData.get(threadID, "data.antiChangeInfoBox", {})) };
		const sub = String(args[0] || "").toLowerCase();
		if (!sub) {
			const token = randomString(8);
			const sent = await message.reply(viewText(getLang, settings), { reply_markup: menuKeyboard(token, getLang, settings) });
			if (sent?.message_id) registerCallbacks(event, token, sent.message_id);
			return sent;
		}
		if (sub == "view") {
			return message.reply(viewText(getLang, settings));
		}
		const value = String(args[1] || "").toLowerCase();
		if (!["avt", "name"].includes(sub) || !["on", "off"].includes(value))
			return message.SyntaxError();
		await applySetting(threadsData, threadID, sub, value == "on");
		return message.reply(getLang(value, sub == "avt" ? "avatar" : "name"));
	},

	onCallback: async function ({ Callback, event, threadsData, api, getLang }) {
		const threadID = Callback.threadID || event.threadID;
		if (!["avt", "name"].includes(Callback.target)) return;
		const current = await threadsData.get(threadID, "data.antiChangeInfoBox", {});
		const settings = await applySetting(threadsData, threadID, Callback.target, !current?.[Callback.target]);
		await api.editMessageText(threadID, Callback.messageID ?? event.messageID, viewText(getLang, settings), {
			reply_markup: menuKeyboard(Callback.token, getLang, settings)
		}).catch(() => { });
	},

	onEvent: async function ({ event, threadsData, role }) {
		if (role >= 1) return;
		const settings = await threadsData.get(event.threadID, "data.antiChangeInfoBox", {});
		if (!settings || typeof settings != "object") return;
		try {
			if (event.logMessageType == "log:thread-name" && settings.name) {
				await global.TeleBot.rawApi.setChatTitle({ chat_id: Number(event.threadID), title: settings.name });
			}
			if (event.logMessageType == "log:thread-image" && settings.avt) {
				await global.TeleBot.rawApi.setChatPhoto({ chat_id: Number(event.threadID), photo: settings.avt });
			}
		}
		catch { }
		return undefined;
	}
};
