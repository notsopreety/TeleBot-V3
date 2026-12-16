const moment = require("moment-timezone");
const { inlineKeyboard, randomString } = require("../../utils.js");

function scheduleText(reward, getLang) {
	let text = "";
	for (let day = 1; day <= 7; day++) {
		const name = day == 7 ? getLang("sunday")
			: day == 6 ? getLang("saturday")
				: day == 5 ? getLang("friday")
					: day == 4 ? getLang("thursday")
						: day == 3 ? getLang("wednesday")
							: day == 2 ? getLang("tuesday")
								: getLang("monday");
		text += `${name}: ${Math.floor(reward.coin * (1.2 ** (day - 1)))} coin, ${Math.floor(reward.exp * (1.2 ** (day - 1)))} exp\n`;
	}
	return text.trim();
}

module.exports = {
	config: {
		name: "daily",
		aliases: ["dailyreward", "reward"],
		version: "1.2",
		author: "TeleBot-V3",
		countDown: 3,
		role: 0,
		category: "economy",
		envConfig: {
			rewardFirstDay: {
				coin: 100,
				exp: 10
			}
		}
	},


	onStart: async function ({ args, message, event, envCommands, usersData, commandName, getLang }) {
		const reward = envCommands[commandName]?.rewardFirstDay || { coin: 100, exp: 10 };
		const timeZone = global.TeleBot?.config?.timeZone || "UTC";
		if (args[0] == "info")
			return message.reply(scheduleText(reward, getLang));

		async function replyWithSchedule(text) {
			const token = randomString(8);
			const sent = await message.reply(text, {
				reply_markup: inlineKeyboard([[{ text: getLang("btnSchedule"), callback_data: `daily:${token}:info` }]])
			});
			if (sent?.message_id)
				global.TeleBot.onCallback.set(`daily:${token}:info`, {
					commandName,
					author: event.senderID,
					token,
					reward
				});
			return sent;
		}

		const today = moment().tz(timeZone).format("DD/MM/YYYY");
		const weekday = moment().tz(timeZone).day(); // 0 Sunday ... 6 Saturday
		const effectiveDay = weekday == 0 ? 7 : weekday;
		const user = await usersData.get(event.senderID);
		if (user.data?.lastTimeGetReward === today)
			return replyWithSchedule(getLang("alreadyReceived"));

		const coin = Math.floor(reward.coin * (1.2 ** (effectiveDay - 1)));
		const exp = Math.floor(reward.exp * (1.2 ** (effectiveDay - 1)));
		await usersData.set(event.senderID, {
			money: Number(user.money || 0) + coin,
			exp: Number(user.exp || 0) + exp,
			data: { ...(user.data || {}), lastTimeGetReward: today }
		});
		return replyWithSchedule(getLang("received", coin, exp));
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		if (!Callback.reward) return;
		global.TeleBot.onCallback.delete(`daily:${Callback.token}:info`);
		await api.editMessageText(event.threadID, event.messageID, scheduleText(Callback.reward, getLang), { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
