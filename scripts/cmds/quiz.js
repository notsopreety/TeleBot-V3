const fs = require("fs");
const path = require("path");
const { randomInt } = require("crypto");
const { inlineKeyboard, randomString } = require("../../utils.js");

const BANK_DIR = path.join(__dirname, "assets", "quiz");
const LETTERS = ["A", "B", "C", "D"];
const timers = new Map();

function loadBank() {
	try {
		return fs.readdirSync(BANK_DIR)
			.filter(file => file.endsWith(".json"))
			.map(file => ({
				category: path.basename(file, ".json"),
				questions: JSON.parse(fs.readFileSync(path.join(BANK_DIR, file), "utf-8"))
			}))
			.filter(group => Array.isArray(group.questions) && group.questions.length);
	}
	catch {
		return [];
	}
}

function pickQuestion(categoryArg) {
	const bank = loadBank();
	if (!bank.length) return null;
	let groups = bank;
	if (categoryArg) {
		const wanted = String(categoryArg).toLowerCase();
		const matched = bank.filter(group => group.category.toLowerCase().includes(wanted));
		if (matched.length) groups = matched;
	}
	const group = groups[randomInt(groups.length)];
	const question = group.questions[randomInt(group.questions.length)];
	if (!question?.question || !question.answer) return null;
	return { ...question, category: group.category };
}

function shuffledOptions(question) {
	const options = LETTERS.map(letter => ({ letter, text: String(question[letter] ?? "") }));
	for (let i = options.length - 1; i > 0; i--) {
		const j = randomInt(i + 1);
		[options[i], options[j]] = [options[j], options[i]];
	}
	return options;
}

function clearQuiz(token) {
	if (timers.has(token)) {
		clearTimeout(timers.get(token));
		timers.delete(token);
	}
	for (let i = 0; i < 4; i++)
		global.TeleBot.onCallback.delete(`quiz:${token}:${i}`);
}

module.exports = {
	config: {
		name: "quiz",
		aliases: ["quizgame"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "game",
		envConfig: {
			reward: 50
		}
	},

	onStart: async function ({ args, message, event, getLang, commandName }) {
		const question = pickQuestion(args[0]);
		if (!question)
			return message.reply(getLang("failed"));

		const token = randomString(8);
		const options = shuffledOptions(question);
		const buttons = options.map((option, i) => ({
			text: LETTERS[i],
			callback_data: `quiz:${token}:${i}`
		}));
		const text = `${question.question}\n\n${LETTERS.map(letter => `[${letter}]. ${question[letter]}`).join("\n")}`;
		const sent = await message.reply(text, { reply_markup: inlineKeyboard([buttons]) });
		if (!sent?.message_id) return sent;

		options.forEach((option, i) => {
			global.TeleBot.onCallback.set(`quiz:${token}:${i}`, {
				commandName,
				token,
				letter: option.letter,
				correctLetter: question.answer,
				threadID: String(event.threadID),
				messageID: sent.message_id,
				questionText: text,
				done: { value: false }
			});
		});

		const timer = setTimeout(async () => {
			timers.delete(token);
			for (let i = 0; i < 4; i++)
				global.TeleBot.onCallback.delete(`quiz:${token}:${i}`);
			try {
				await message.edit(`${question.question}\n\n${getLang("timeoutMsg", question.answer)}`, sent.message_id);
			}
			catch { }
		}, 60000);
		timer.unref?.();
		timers.set(token, timer);
		return sent;
	},

	onCallback: async function ({ Callback, event, message, api, getLang, usersData, envCommands, commandName }) {
		if (Callback.done?.value) return;
		const pickedLetter = Callback.letter;
		if (pickedLetter !== Callback.correctLetter) {
			await api.answerCallbackQuery(event.callbackQueryID, getLang("wrongMsg")).catch(() => { });
			return;
		}

		Callback.done.value = true;
		clearQuiz(Callback.token);
		const reward = Number(envCommands[commandName]?.reward || 50);
		await usersData.addMoney(event.senderID, reward).catch(() => { });
		const user = await usersData.get(event.senderID).catch(() => null);
		const name = user?.name || event.userInfo?.name || String(event.senderID);
		const text = `${Callback.questionText}\n\n${getLang("correctMsg", name, reward)}`;
		await api.editMessageText(Callback.threadID, Callback.messageID, text, { reply_markup: { inline_keyboard: [] } }).catch(() => { });
	}
};
