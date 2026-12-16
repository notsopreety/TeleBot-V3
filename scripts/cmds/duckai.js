const axios = require("axios");

const DEFAULT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const historyCache = new Map();
const modelCache = new Map();
let modelsCache = { at: 0, list: null };

function apiBase(envGlobal) {
	const custom = envGlobal?.samirAiApiUrl || global.TeleBot.config?.externalApis?.samirAiApiUrl || "";
	const root = String(custom || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
	return root.endsWith("/ai") ? root : root + "/ai";
}

function apiHeaders(envGlobal) {
	const key = envGlobal?.samirAiApiKey || global.TeleBot.config?.externalApis?.samirAiApiKey || "";
	return key ? { Authorization: `Bearer ${key}` } : {};
}

async function fetchModels(envGlobal) {
	if (modelsCache.list && Date.now() - modelsCache.at < 5 * 60 * 1000)
		return modelsCache.list;
	const { data } = await axios.get(`${apiBase(envGlobal)}/models`, { headers: apiHeaders(envGlobal), timeout: 15000 });
	const list = data?.data?.models || [];
	if (list.length) modelsCache = { at: Date.now(), list };
	return list;
}

function resolveModelChoice(models, choice) {
	if (!choice) return null;
	const needle = String(choice).toLowerCase();
	const byIndex = Number.parseInt(needle, 10);
	if (!isNaN(byIndex) && String(byIndex) === needle && models[byIndex - 1]) return models[byIndex - 1];
	return models.find(model =>
		model.id.toLowerCase().includes(needle) ||
		String(model.name || "").toLowerCase().includes(needle)
	) || null;
}

function defaultModel(models) {
	return models.find(model => model.isDefault)?.id || models[0]?.id || DEFAULT_MODEL;
}

function shortModel(models, modelId) {
	return models.find(model => model.id === modelId)?.name || String(modelId).split("/").pop() || modelId;
}

async function loadState(threadID, globalData) {
	if (!historyCache.has(threadID)) {
		const saved = await globalData.get(`duckai-history-${threadID}`, "data", []).catch(() => []);
		historyCache.set(threadID, Array.isArray(saved) ? saved : []);
	}
	if (!modelCache.has(threadID)) {
		const saved = await globalData.get(`duckai-model-${threadID}`, "data", "").catch(() => "");
		if (saved) modelCache.set(threadID, saved);
	}
}

async function saveHistory(threadID, globalData) {
	const history = (historyCache.get(threadID) || []).slice(-20);
	historyCache.set(threadID, history);
	await globalData.get(`duckai-history-${threadID}`, "data", []).catch(() => { });
	await globalData.set(`duckai-history-${threadID}`, history, "data").catch(() => { });
}

async function saveModel(threadID, globalData) {
	await globalData.get(`duckai-model-${threadID}`, "data", "").catch(() => { });
	await globalData.set(`duckai-model-${threadID}`, modelCache.get(threadID) || "", "data").catch(() => { });
}

function startTyping(chatId) {
	const send = () => {
		try {
			global.TeleBot.rawApi?.sendChatAction?.({ chat_id: Number(chatId), action: "thinking" })?.catch?.(() => { });
		}
		catch { }
	};
	send();
	const timer = setInterval(send, 4000);
	timer.unref?.();
	return () => clearInterval(timer);
}

function formatAnswer(payload, modelLabel, getLang) {
	let text = "";
	if (payload.reasoning) {
		const reasoning = String(payload.reasoning).trim();
		const clipped = reasoning.length > 1800 ? reasoning.slice(0, 1800) + "…" : reasoning;
		text += `${getLang("thinkingLabel")}\n${clipped.split("\n").map(line => `> ${line}`).join("\n")}\n\n`;
	}
	text += String(payload.response || "").trim();
	text += `\n\n— 🤖 ${modelLabel}`;
	return text;
}

async function runAsk({ message, event, prompt, envGlobal, envCommands, commandName, globalData, getLang }) {
	await loadState(String(event.threadID), globalData);
	let models = [];
	try {
		models = await fetchModels(envGlobal);
	}
	catch { }
	let model = modelCache.get(String(event.threadID)) || defaultModel(models);
	const system = envCommands[commandName]?.systemPrompt || undefined;

	const stopTyping = startTyping(event.threadID);
	let payload;
	try {
		const { data } = await axios.post(`${apiBase(envGlobal)}/chat`, {
			prompt,
			model,
			history: historyCache.get(String(event.threadID)) || [],
			system
		}, { headers: apiHeaders(envGlobal), timeout: 90000 });
		payload = data?.data;
		if (!payload?.response) throw new Error(data?.message || "Empty AI response");
	}
	catch (error) {
		stopTyping();
		if (error.response?.status === 429)
			return message.reply(getLang("rateLimited"));
		return message.reply(getLang("failed"));
	}
	stopTyping();

	const history = historyCache.get(String(event.threadID)) || [];
	history.push({ role: "user", content: prompt }, { role: "assistant", content: payload.response });
	historyCache.set(String(event.threadID), history.slice(-20));
	saveHistory(String(event.threadID), globalData).catch(() => { });

	const sent = await message.reply(formatAnswer(payload, shortModel(models, payload.model || model), getLang));
	if (sent?.message_id) {
		// No author on purpose: the whole chat shares one conversation,
		// so anyone may continue it by replying to an answer.
		global.TeleBot.onReply.set(sent.message_id, { commandName, messageID: sent.message_id });
	}
	return sent;
}

module.exports = {
	config: {
		name: "duckai",
		aliases: ["gpt", "ai", "chat"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "ai"
	},

	onStart: async function ({ args, message, event, getLang, envCommands, envGlobal, commandName, globalData, removeCommandNameFromBody }) {
		const threadID = String(event.threadID);
		await loadState(threadID, globalData);

		if (args[0] == "reset") {
			historyCache.set(threadID, []);
			saveHistory(threadID, globalData).catch(() => { });
			return message.reply(getLang("reset"));
		}

		if (args[0] == "model") {
			let models = [];
			try {
				models = await fetchModels(envGlobal);
			}
			catch { }
			if (!models.length) return message.reply(getLang("failed"));

			if (!args[1]) {
				const current = shortModel(models, modelCache.get(threadID) || defaultModel(models));
				const rows = [];
				for (let i = 0; i < models.length; i += 2) {
					rows.push(models.slice(i, i + 2).map((model, offset) => ({
						text: `${model.isDefault ? "⭐ " : ""}${model.name}`,
						callback_data: `duckai-model:${i + offset}`
					})));
				}
				const { inlineKeyboard } = require("../../utils.js");
				const sent = await message.reply(`${getLang("chooseModel")}\n${getLang("currentModel", current)}`, {
					reply_markup: inlineKeyboard(rows)
				});
				if (sent?.message_id) {
					models.forEach((model, i) => {
						global.TeleBot.onCallback.set(`duckai-model:${i}`, {
							commandName,
							author: event.senderID,
							models,
							index: i,
							messageID: sent.message_id
						});
					});
				}
				return sent;
			}

			const picked = resolveModelChoice(models, args[1]);
			if (!picked) return message.reply(getLang("modelNotFound", args[1]));
			modelCache.set(threadID, picked.id);
			await saveModel(threadID, globalData);
			return message.reply(getLang("modelSet", picked.name));
		}

		let prompt = (removeCommandNameFromBody ? removeCommandNameFromBody() : "") || args.join(" ");
		let inlineChoice = null;
		const modelFlag = prompt.match(/--model[:=](\S+)/i);
		if (modelFlag) {
			inlineChoice = modelFlag[1];
			prompt = prompt.replace(modelFlag[0], "").trim();
		}
		if (!prompt && event.messageReply?.body) prompt = String(event.messageReply.body).trim();
		if (!prompt) return message.reply(getLang("missing"));

		if (inlineChoice) {
			try {
				const models = await fetchModels(envGlobal);
				const picked = resolveModelChoice(models, inlineChoice);
				if (picked) {
					modelCache.set(threadID, picked.id);
					await saveModel(threadID, globalData);
				}
			}
			catch { }
		}

		return runAsk({ message, event, prompt, envGlobal, envCommands, commandName, globalData, getLang });
	},

	onCallback: async function ({ Callback, event, api, globalData, getLang }) {
		const picked = Callback.models?.[Callback.index];
		if (!picked) return;
		const threadID = String(event.threadID);
		modelCache.set(threadID, picked.id);
		await saveModel(threadID, globalData);
		if (Callback.messageID) {
			await api.editMessageText(threadID, Callback.messageID, getLang("modelSet", picked.name), { reply_markup: { inline_keyboard: [] } }).catch(() => { });
		}
	},

	onReply: async function ({ message, event, Reply, getLang, envCommands, envGlobal, commandName, globalData }) {
		const prompt = String(event.body || "").trim();
		if (!prompt) return;
		void Reply;
		return runAsk({ message, event, prompt, envGlobal, envCommands, commandName, globalData, getLang });
	}
};
