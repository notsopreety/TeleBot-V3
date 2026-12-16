const { randomString, inlineKeyboard } = require("../../utils.js");

const rows = [
	{ col: 4, row: 10, rewardPoint: 1 },
	{ col: 5, row: 12, rewardPoint: 2 },
	{ col: 6, row: 15, rewardPoint: 3 }
];

function makeCode(col) {
	const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	for (let index = digits.length - 1; index > 0; index--) {
		const randomIndex = Math.floor(Math.random() * (index + 1));
		[digits[index], digits[randomIndex]] = [digits[randomIndex], digits[index]];
	}
	return digits.slice(0, col).join("");
}

function scoreGuess(code, guess) {
	let correctDigits = 0;
	let correctPlaces = 0;
	for (let index = 0; index < guess.length; index++) {
		if (code.includes(guess[index])) correctDigits++;
		if (code[index] === guess[index]) correctPlaces++;
	}
	return { correctDigits, correctPlaces };
}

const MENU_ACTIONS = ["single4", "single5", "single6", "multi4", "multi5", "multi6", "rank"];

async function buildRanking({ page, globalData, usersData, getLang }) {
	const ranking = await globalData.get("guessnumber-ranking", "data", {});
	const entries = Object.entries(ranking)
		.map(([userID, stats]) => ({ userID, ...stats }))
		.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
	if (!entries.length) return null;
	const perPage = 10;
	const totalPage = Math.ceil(entries.length / perPage);
	const current = Math.max(1, Math.min(Number.parseInt(page, 10) || 1, totalPage));
	const lines = [];
	for (let index = (current - 1) * perPage; index < Math.min(entries.length, current * perPage); index++) {
		const entry = entries[index];
		const user = await usersData.get(entry.userID).catch(() => null);
		lines.push(`${index + 1}. ${user?.name || entry.userID}: ${entry.score || 0} point(s)`);
	}
	return getLang("charts", lines.join("\n"), current, totalPage);
}

async function showMenu({ message, event, getLang, commandName }) {
	const token = randomString(8);
	const button = (text, action) => ({ text, callback_data: `guessnumber:${token}:${action}` });
	const sent = await message.reply(getLang("menuTitle"), {
		reply_markup: inlineKeyboard([
			[
				button(getLang("btnSingle", 4), "single4"),
				button(getLang("btnSingle", 5), "single5"),
				button(getLang("btnSingle", 6), "single6")
			],
			[
				button(getLang("btnMulti", 4), "multi4"),
				button(getLang("btnMulti", 5), "multi5"),
				button(getLang("btnMulti", 6), "multi6")
			],
			[button(getLang("btnRank"), "rank")]
		])
	});
	if (sent?.message_id) {
		for (const action of MENU_ACTIONS)
			global.TeleBot.onCallback.set(`guessnumber:${token}:${action}`, {
				commandName,
				author: event.senderID,
				token,
				action
			});
	}
	return sent;
}

async function startGame({ message, event, api, globalData, getLang, commandName, col, mode, editMessageID }) {
	const row = rows.find(item => item.col === col);
	const code = makeCode(col);
	const games = await globalData.get("guessnumber-games", "data", {});
	const text = getLang("created", col, row.row);
	const token = randomString(8);
	const participants = [String(event.senderID)];
	const joinKeyboard = mode == "multi"
		? inlineKeyboard([[{ text: getLang("joinBtn"), callback_data: `guessnumber:${token}:join` }]])
		: undefined;
	const sent = editMessageID
		? await api.editMessageText(event.threadID, editMessageID, text, joinKeyboard ? { reply_markup: joinKeyboard } : {}).catch(() => null)
		: await message.reply(text, joinKeyboard ? { reply_markup: joinKeyboard } : undefined);
	const messageID = editMessageID || sent?.message_id;
	if (!messageID) return sent;
	games[String(messageID)] = {
		code,
		col,
		mode,
		reward: row.rewardPoint,
		guessesLeft: row.row,
		author: String(event.senderID),
		threadID: String(event.threadID),
		players: {},
		participants,
		token,
		messageID,
		text,
		startedAt: Date.now(),
		commandName
	};
	await globalData.set("guessnumber-games", games, "data");
	global.TeleBot.onReply.set(Number(messageID), { commandName, messageID, author: event.senderID, participants });
	if (mode == "multi")
		global.TeleBot.onCallback.set(`guessnumber:${token}:join`, { commandName, token });
	return sent;
}

module.exports = {
	config: {
		name: "guessnumber",
		aliases: ["guessnum"],
		version: "1.1",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "game",
	},


	onStart: async function ({ message, event, getLang, commandName, args, globalData, usersData, role, api }) {
		if (!args[0])
			return showMenu({ message, event, getLang, commandName });

		if (args[0] == "rank") {
			const text = await buildRanking({ page: args[1], globalData, usersData, getLang });
			return message.reply(text || getLang("noScore"));
		}

		if (args[0] == "info") {
			let targetID = String(event.senderID);
			if (event.messageReply?.senderID) targetID = String(event.messageReply.senderID);
			else if (Object.keys(event.mentions || {}).length) targetID = String(Object.keys(event.mentions)[0]);
			else if (/^\d+$/.test(String(args[1] || ""))) targetID = String(args[1]);
			const ranking = await globalData.get("guessnumber-ranking", "data", {});
			const stats = ranking[targetID];
			if (!stats) return message.reply(getLang("notFoundUser", targetID));
			const user = await usersData.get(targetID).catch(() => null);
			const winRate = stats.games ? Math.round((Number(stats.wins || 0) / Number(stats.games)) * 100) : 0;
			return message.reply(getLang("userRankInfo", user?.name || targetID, stats.score || 0, stats.games || 0, stats.wins || 0, stats.losses || 0, winRate, `${Math.round((stats.totalTime || 0) / 1000)}s`));
		}

		if (args[0] == "reset") {
			if (role < 2) return message.reply(getLang("noPermissionReset"));
			await globalData.set("guessnumber-ranking", {}, "data");
			return message.reply(getLang("resetRankSuccess"));
		}

		let col = 4;
		let mode = "single";
		if (args[0] && [4, 5, 6].includes(Number(args[0]))) col = Number(args[0]);
		else if (args[0] && !["single", "multi"].includes(String(args[0]).toLowerCase())) return message.reply(getLang("invalidCol"));
		if (args[1] || (args[0] && ["single", "multi"].includes(String(args[0]).toLowerCase()))) {
			const candidate = String(args[1] || args[0]).toLowerCase();
			if (["single", "multi"].includes(candidate)) mode = candidate;
			else return message.reply(getLang("invalidMode"));
		}

		return startGame({ message, event, api, globalData, getLang, commandName, col, mode });
	},

	onReply: async function ({ message, event, Reply, globalData, usersData, getLang }) {
		const games = await globalData.get("guessnumber-games", "data", {});
		const game = games[String(Reply.messageID)];
		if (!game) return;
		const participants = (game.participants || [String(game.author)]).map(String);
		if (!participants.includes(String(event.senderID)))
			return message.reply(getLang("notParticipant"));

		const guess = String(event.body || "").trim();
		if (!/^\d+$/.test(guess) || guess.length !== game.col || new Set(guess).size !== game.col)
			return message.reply(getLang("invalidNumbers", game.col));

		game.guessesLeft--;
		game.players[String(event.senderID)] = (game.players[String(event.senderID)] || 0) + 1;
		const ranking = await globalData.get("guessnumber-ranking", "data", {});
		const stats = ranking[String(event.senderID)] || { score: 0, games: 0, wins: 0, losses: 0, totalTime: 0 };
		ranking[String(event.senderID)] = stats;

		if (guess === game.code) {
			stats.score = Number(stats.score || 0) + game.reward;
			stats.wins = Number(stats.wins || 0) + 1;
			stats.games = Number(stats.games || 0) + 1;
			stats.totalTime = Number(stats.totalTime || 0) + (Date.now() - game.startedAt);
			await globalData.set("guessnumber-ranking", ranking, "data");
			delete games[String(Reply.messageID)];
			global.TeleBot.onCallback.delete(`guessnumber:${game.token}:join`);
			await globalData.set("guessnumber-games", games, "data");
			Reply.delete?.();
			const user = await usersData.get(event.senderID).catch(() => null);
			const tries = Object.values(game.players).reduce((sum, value) => sum + value, 0);
			return message.reply(getLang("win", user?.name || event.senderID, game.code, tries, game.reward));
		}

		if (game.guessesLeft <= 0) {
			stats.losses = Number(stats.losses || 0) + 1;
			stats.games = Number(stats.games || 0) + 1;
			stats.totalTime = Number(stats.totalTime || 0) + (Date.now() - game.startedAt);
			await globalData.set("guessnumber-ranking", ranking, "data");
			delete games[String(Reply.messageID)];
			global.TeleBot.onCallback.delete(`guessnumber:${game.token}:join`);
			await globalData.set("guessnumber-games", games, "data");
			Reply.delete?.();
			return message.reply(getLang("loss", game.code));
		}

		const { correctDigits, correctPlaces } = scoreGuess(game.code, guess);
		await globalData.set("guessnumber-games", games, "data");
		return message.reply(getLang("hint", correctDigits, correctPlaces, game.guessesLeft));
	},

	onCallback: async function ({ Callback, event, message, api, globalData, usersData, getLang, commandName }) {
		if (Callback.action) {
			for (const action of MENU_ACTIONS)
				global.TeleBot.onCallback.delete(`guessnumber:${Callback.token}:${action}`);
			if (Callback.action == "rank") {
				const text = await buildRanking({ page: 1, globalData, usersData, getLang });
				await api.editMessageText(event.threadID, event.messageID, text || getLang("noScore"), { reply_markup: { inline_keyboard: [] } }).catch(() => { });
				return;
			}
			const mode = Callback.action.startsWith("multi") ? "multi" : "single";
			const col = Number(Callback.action.slice(-1));
			return startGame({ message, event, api, globalData, getLang, commandName, col, mode, editMessageID: event.messageID });
		}

		const games = await globalData.get("guessnumber-games", "data", {});
		const entry = Object.entries(games).find(([, game]) => game.token === Callback.token);
		if (!entry) return;
		const [messageID, game] = entry;
		if (!game.participants) game.participants = [String(game.author)];
		const uid = String(event.senderID);
		if (!game.participants.map(String).includes(uid)) game.participants.push(uid);
		await globalData.set("guessnumber-games", games, "data");
		const replyEntry = global.TeleBot.onReply.get(Number(messageID));
		if (replyEntry) replyEntry.participants = game.participants;
		const text = `${game.text}\n${getLang("playersLine", game.participants.length)}`;
		const keyboard = game.mode == "multi"
			? inlineKeyboard([[{ text: getLang("joinBtn"), callback_data: `guessnumber:${game.token}:join` }]])
			: undefined;
		await api.editMessageText(game.threadID, game.messageID, text, keyboard ? { reply_markup: keyboard } : {}).catch(() => { });
	}
};
