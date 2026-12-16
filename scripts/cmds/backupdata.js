const fs = require("fs");
const path = require("path");
const { axios, randomString, inlineKeyboard } = require("../../utils.js");

module.exports = {
	config: {
		name: "backupdata",
		aliases: ["backup", "databackup", "backuprestore"],
		version: "1.1",
		author: "TeleBot-V3",
		countDown: 10,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ args, commandName, api, message, event, getLang }) {
		if (String(args?.[0] || "").toLowerCase() == "restore") {
			const document = (event.messageReply?.attachments || []).find(item => item.type == "document" && item.file_id);
			if (!event.messageReply) return message.reply(getLang("restoreNeedReply"));
			if (!document || (document.file_name && !/\.json$/i.test(document.file_name)))
				return message.reply(getLang("wrongFile"));
			let raw;
			try {
				const link = await api.getFileLink(document.file_id);
				if (!link) throw new Error("missing file link");
				const response = await axios.get(link, { responseType: "arraybuffer", timeout: 60000 });
				raw = Buffer.from(response.data).toString("utf-8");
			}
			catch {
				return message.reply(getLang("downloadFailed"));
			}
			let parsed;
			try {
				parsed = JSON.parse(raw);
			}
			catch {
				return message.reply(getLang("invalidJson"));
			}
			if (!parsed || typeof parsed != "object" || Array.isArray(parsed)
				|| !Array.isArray(parsed.users) || !Array.isArray(parsed.threads) || !Array.isArray(parsed.global)
				|| (parsed.dashboard != null && !Array.isArray(parsed.dashboard))
				|| [...parsed.users, ...parsed.threads, ...parsed.global, ...(parsed.dashboard || [])]
					.some(item => !item || typeof item != "object" || Array.isArray(item)))
				return message.reply(getLang("invalidBackup"));
			parsed.dashboard = parsed.dashboard || [];
			const token = randomString(8);
			const sent = await message.reply(getLang("confirmRestore", parsed.users.length, parsed.threads.length, parsed.global.length, parsed.dashboard.length), {
				reply_markup: inlineKeyboard([[
					{ text: getLang("btnYesRestore"), callback_data: `backupdata:${token}:yes` },
					{ text: getLang("btnCancel"), callback_data: `backupdata:${token}:no` }
				]])
			});
			if (sent?.message_id) {
				for (const choice of ["yes", "no"]) {
					global.TeleBot.onCallback.set(`backupdata:${token}:${choice}`, {
						commandName,
						author: event.senderID,
						token,
						choice,
						parsed
					});
				}
			}
			return sent;
		}
		await message.reply(getLang("sending"));
		try {
			await global.db.database?.flush?.();
		}
		catch { }
		const payload = {
			exportedAt: new Date().toISOString(),
			users: global.db.allUserData,
			threads: global.db.allThreadData,
			global: global.db.allGlobalData,
			dashboard: global.db.allDashBoardData
		};
		const tmpDir = path.join(__dirname, "tmp");
		fs.mkdirSync(tmpDir, { recursive: true });
		const file = path.join(tmpDir, `telebot-backup-${Date.now()}.json`);
		fs.writeFileSync(file, JSON.stringify(payload, null, 2));
		await message.reply({
			body: getLang("backupCaption", global.db.allUserData.length, global.db.allThreadData.length),
			attachment: fs.readFileSync(file)
		});
		setTimeout(() => fs.promises.unlink(file).catch(() => { }), 30000);
		return undefined;
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		if (String(event.senderID) !== String(Callback.author)) return;
		for (const choice of ["yes", "no"])
			global.TeleBot.onCallback.delete(`backupdata:${Callback.token}:${choice}`);
		const edit = text => api.editMessageText(event.threadID, event.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
		if (Callback.choice !== "yes") return edit(`⌛ ${getLang("cancelled")}`);
		await edit(`⏳ ${getLang("restoring")}`);
		const parsed = Callback.parsed || {};
		try {
			const database = global.db.database;
			if (!database?.replaceAll) throw new Error("database unavailable");
			await database.replaceAll("users", parsed.users);
			await database.replaceAll("threads", parsed.threads);
			await database.replaceAll("global", parsed.global);
			await database.replaceAll("dashboard", parsed.dashboard || []);
			global.db.allUserData = parsed.users;
			global.db.allThreadData = parsed.threads;
			global.db.allGlobalData = parsed.global;
			global.db.allDashBoardData = parsed.dashboard || [];
			await database.flush?.();
		}
		catch {
			return edit(`❌ ${getLang("restoreFailed")}`);
		}
		return edit(`✅ ${getLang("restored", parsed.users.length, parsed.threads.length, parsed.global.length, (parsed.dashboard || []).length)}`);
	}
};
