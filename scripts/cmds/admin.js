const fs = require("fs");
const { inlineKeyboard, randomString } = require("../../utils.js");

async function namesOf(usersData, uids) {
	const pairs = await Promise.all(uids.map(async (uid) => ({
		uid,
		name: (await usersData.getName(uid).catch(() => null)) || uid
	})));
	return pairs.map(({ uid, name }) => `• ${name} (${uid})`).join("\n");
}

module.exports = {
	config: {
		name: "admin",
		aliases: ["admins", "botadmin", "adminlist"],
		version: "1.6",
		author: "TeleBot-V3",
		countDown: 5,
		role: 2,
		category: "admin",
	},


	onStart: async function ({ message, args, usersData, event, getLang }) {
		const config = global.TeleBot.config;
		if (!Array.isArray(config.adminBot)) config.adminBot = [];

		function writeConfig() {
			fs.writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));
		}

		function collectUids() {
			let uids = [];
			if (Object.keys(event.mentions || {}).length > 0)
				uids = Object.keys(event.mentions);
			else if (event.messageReply?.senderID)
				uids.push(String(event.messageReply.senderID));
			else
				uids = args.filter(arg => !isNaN(arg)).map(String);
			return [...new Set(uids.map(String))];
		}

		if (!args.length) {
			const token = randomString(8);
			const sent = await message.reply(getLang("menu"), {
				reply_markup: inlineKeyboard([
					[{ text: getLang("btnList"), callback_data: `admin:${token}:list` }],
					[
						{ text: getLang("btnAdd"), callback_data: `admin:${token}:add` },
						{ text: getLang("btnRemove"), callback_data: `admin:${token}:remove` }
					]
				])
			});
			if (sent?.message_id) {
				for (const action of ["list", "add", "remove"]) {
					global.TeleBot.onCallback.set(`admin:${token}:${action}`, {
						commandName: "admin",
						author: event.senderID,
						token,
						action,
						threadID: String(event.threadID),
						messageID: sent.message_id
					});
				}
			}
			return sent;
		}

		switch (args[0]) {
			case "add":
			case "-a": {
				if (!args[1] && !event.messageReply && !Object.keys(event.mentions || {}).length)
					return message.reply(getLang("missingIdAdd"));
				const uids = collectUids();
				if (!uids.length)
					return message.reply(getLang("missingIdAdd"));

				const notAdminIds = [];
				const adminIds = [];
				for (const uid of uids) {
					if (config.adminBot.map(String).includes(String(uid)))
						adminIds.push(uid);
					else
						notAdminIds.push(uid);
				}

				config.adminBot.push(...notAdminIds);
				writeConfig();
				return message.reply(
					(notAdminIds.length > 0 ? getLang("added", notAdminIds.length, await namesOf(usersData, notAdminIds)) : "")
					+ (adminIds.length > 0 ? getLang("alreadyAdmin", adminIds.length, adminIds.map(uid => `• ${uid}`).join("\n")) : "")
				);
			}
			case "remove":
			case "-r": {
				if (!args[1] && !event.messageReply && !Object.keys(event.mentions || {}).length)
					return message.reply(getLang("missingIdRemove"));
				const uids = collectUids();
				if (!uids.length)
					return message.reply(getLang("missingIdRemove"));

				const notAdminIds = [];
				const adminIds = [];
				for (const uid of uids) {
					if (config.adminBot.map(String).includes(String(uid)))
						adminIds.push(uid);
					else
						notAdminIds.push(uid);
				}
				for (const uid of adminIds)
					config.adminBot.splice(config.adminBot.findIndex(item => String(item) === String(uid)), 1);
				writeConfig();
				return message.reply(
					(adminIds.length > 0 ? getLang("removed", adminIds.length, await namesOf(usersData, adminIds)) : "")
					+ (notAdminIds.length > 0 ? getLang("notAdmin", notAdminIds.length, notAdminIds.map(uid => `• ${uid}`).join("\n")) : "")
				);
			}
			case "list":
			case "-l": {
				return message.reply(getLang("listAdmin", await namesOf(usersData, config.adminBot.map(String))));
			}
			default:
				return message.SyntaxError();
		}
	},

	onCallback: async function ({ Callback, event, usersData, api, getLang, prefix }) {
		if (Callback.action == "list") {
			Callback.delete?.();
			for (const action of ["add", "remove"])
				global.TeleBot.onCallback.delete(`admin:${Callback.token}:${action}`);
			const config = global.TeleBot.config;
			await api.editMessageText(event.threadID, Callback.messageID ?? event.messageID, getLang("listAdmin", await namesOf(usersData, (config.adminBot || []).map(String))), {
				reply_markup: { inline_keyboard: [] }
			}).catch(() => { });
			return;
		}
		const hint = Callback.action == "add" ? getLang("addHint", prefix) : getLang("removeHint", prefix);
		await api.answerCallbackQuery(event.callbackQueryID, hint, { show_alert: true }).catch(() => { });
	}
};
