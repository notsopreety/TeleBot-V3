const assert = require("assert");
const path = require("path");

process.env.NODE_ENV = process.env.NODE_ENV || "test";

async function main() {
	const log = require("../logger/log.js");
	const utils = require("../utils.js");

	global.TeleBot = {
		startTime: Date.now(),
		commands: new Map(),
		eventCommands: new Map(),
		commandFilesPath: [],
		eventCommandsFilesPath: [],
		aliases: new Map(),
		onFirstChat: [],
		onChat: [],
		onEvent: [],
		onAnyEvent: [],
		onReply: new Map(),
		onReaction: new Map(),
		onCallback: new Map(),
		config: {
			botName: "TeleBot",
			prefix: "/",
			language: "en",
			timeZone: "UTC",
			adminBot: ["1001"],
			adminOnly: { enable: false, ignoreCommand: [] },
			whiteListMode: { enable: false, whiteListIds: [] },
			whiteListModeThread: { enable: false, whiteListThreadIds: [] },
			database: { type: "json" },
			hideNotiMessage: {
				commandNotFound: false, adminOnly: false, threadBanned: false, userBanned: false,
				needRoleToUseCmd: false, needRoleToUseCmdOnReply: false, needRoleToUseCmdOnReaction: false
			},
			logEvents: { disableAll: true },
			optionsTelegram: { setMyCommands: false, parseMode: "Markdown" },
			externalApis: {}
		},
		configCommands: {
			commandBanned: {},
			envGlobal: {},
			envCommands: {
				daily: { rewardFirstDay: { coin: 100, exp: 10 } },
				rank: { deltaNext: 5 },
				rankup: { deltaNext: 5 },
				notification: { delayPerChat: 10 },
				appstore: { limitResult: 3 },
				warn: { maxWarn: 3 },
				badwords: { action: "delete", warn: true },
				duckai: { systemPrompt: "test" }
			},
			envEvents: { logsbot: { allow: true } }
		},
		envCommands: {},
		envEvents: {},
		envGlobal: {},
		bot: null,
		api: null,
		rawApi: null,
		botInfo: { id: 9999, username: "TeleBotTest", first_name: "TeleBot" },
		botID: "9999",
		botUsername: "TeleBotTest",
		userCache: new Map()
	};
	global.TeleBot.envCommands = global.TeleBot.configCommands.envCommands;
	global.TeleBot.envEvents = global.TeleBot.configCommands.envEvents;
	global.TeleBot.envGlobal = global.TeleBot.configCommands.envGlobal;

	global.db = {
		allThreadData: [], allUserData: [], allDashBoardData: [], allGlobalData: [],
		receivedTheFirstMessage: {}, database: null,
		usersData: null, threadsData: null, globalData: null, dashBoardData: null
	};
	global.client = {
		dirConfig: path.join(__dirname, "..", "config.json"),
		dirConfigCommands: path.join(__dirname, "..", "configCommands.json"),
		countDown: {}, cache: {},
		database: { creatingThreadData: [], creatingUserData: [], creatingDashBoardData: [], creatingGlobalData: [] },
		commandBanned: {}
	};
	global.temp = {
		createThreadDataError: [], createUserDataError: [],
		filesOfGoogleDrive: { arraybuffer: {}, stream: {}, fileNames: {} },
		contentScripts: { cmds: {}, events: {} }
	};
	global.utils = utils;
	utils.loadLangFile("en");

	// Mock Telegram bot + Api
	let nextMessageID = 1000;
	const sentMessages = [];
	const sentParams = [];
	let photoCalls = 0;
	const editedTexts = [];
	const editedParams = [];
	const callbackAnswers = [];
	const deletedIds = new Set();
	let failMarkdown = false;
	let slowNextSend = false;
	class MockBot {
		constructor() {
			this.api = {
				sendMessage: async (params) => {
					if (params.reply_to_message_id && deletedIds.has(params.reply_to_message_id))
						throw new Error("Bad Request: message to be replied not found");
					if (slowNextSend && String(params.text || "").includes("Command List")) {
						slowNextSend = false;
						await new Promise(resolve => setTimeout(resolve, 600));
					}
					if (failMarkdown && params.parse_mode)
						throw new Error("Bad Request: can't parse entities: Unsupported start tag");
					sentParams.push(params);
					const message = { message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" }, text: params.text };
					sentMessages.push(message);
					return message;
				},
				sendPhoto: async (params) => { photoCalls++; sentMessages.push({ message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" }, text: params.caption || "" }); return { message_id: nextMessageID - 1, chat: { id: params.chat_id, type: "private" } }; },
				sendVideo: async (params) => ({ message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" } }),
				sendAudio: async (params) => ({ message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" } }),
				sendDocument: async (params) => ({ message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" } }),
				sendAnimation: async (params) => ({ message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" } }),
				sendMediaGroup: async (params) => {
					sentMessages.push({ message_id: nextMessageID, chat: { id: params.chat_id, type: "private" }, text: params.media?.[0]?.caption || "" });
					return params.media.map(() => ({ message_id: nextMessageID++, chat: { id: params.chat_id, type: "private" } }));
				},
				getChat: async ({ chat_id }) => ({ id: chat_id, type: "private", first_name: "Tester" }),
				getChatAdministrators: async () => [],
				getChatMemberCount: async () => 1,
				getUserProfilePhotos: async () => ({ photos: [[{ file_id: "photo-file" }]] }),
				getFile: async () => ({ file_path: "photos/photo.jpg" }),
				banChatMember: async () => true,
				unbanChatMember: async () => true,
				deleteMessage: async (params) => { deletedIds.add(params.message_id); return true; },
				setMessageReaction: async () => true,
				editMessageText: async (params) => { editedTexts.push(params.text); editedParams.push(params); return { message_id: params.message_id, chat: { id: params.chat_id }, text: params.text }; },
				answerCallbackQuery: async (params) => { callbackAnswers.push(params); return true; }
			};
		}
	}
	const bot = new MockBot();
	global.TeleBot.bot = bot;
	const { createApi } = require("../bot/apiAdapter.js");
	const api = createApi(bot);
	global.TeleBot.api = api;
	global.TeleBot.rawApi = bot.api;

	const loadData = require("../bot/login/loadData.js");
	const controller = await loadData(api);
	const { usersData, threadsData, globalData, dashBoardData } = controller;

	// DB roundtrip (start from a clean slate so re-runs are deterministic)
	await usersData.remove("1001").catch(() => { });
	await threadsData.remove("1001").catch(() => { });
	await threadsData.remove("-100555").catch(() => { });
	const user = await usersData.create("1001", { name: "Tester", firstName: "Tester", username: "tester" });
	assert.strictEqual(user.name, "Tester", "user create");
	await usersData.addMoney("1001", 50);
	assert.strictEqual(await usersData.getMoney("1001"), 50, "money");
	await usersData.set("1001", "away", "data.busy");
	assert.strictEqual(await usersData.get("1001", "data.busy"), "away", "busy reason stored");

	const thread = await threadsData.create("1001", { chat: { id: 1001, type: "private", first_name: "Tester" }, isGroup: false, members: [{ userID: "1001", name: "Tester" }] });
	assert.strictEqual(thread.isGroup, false, "private thread");
	await globalData.get("analytics", "data", {});
	await globalData.set("analytics", { help: 1 }, "data");
	assert.strictEqual((await globalData.get("analytics", "data")).help, 1, "global data");

	// Load scripts
	const loadScripts = require("../bot/login/loadScripts.js");
	const summary = await loadScripts({ api, usersData, threadsData, globalData, dashBoardData });
	assert.strictEqual(summary.errors.length, 0, `script load errors: ${summary.errors.map(item => `${item.file}: ${item.error.message}`).join("; ")}`);
	for (const name of ["help", "balance", "daily", "rank", "ban", "warn", "rules", "start"]) {
		assert(global.TeleBot.commands.has(name), `missing command ${name}`);
	}
	for (const name of ["welcome", "leave", "checkwarn"]) {
		assert(global.TeleBot.eventCommands.has(name), `missing event ${name}`);
	}
	assert(global.TeleBot.aliases.has("bal"), "alias bal");
	assert(global.TeleBot.onChat.includes("rank"), "rank onChat registered");

	// Handler dispatch
	const createHandler = require("../bot/handler/handlerEvents.js");
	const handleUpdate = createHandler(bot, api, usersData, threadsData, globalData, dashBoardData);

	function messageUpdate(text, fromID = 1001, chatID = 1001) {
		return {
			update_id: Math.floor(Math.random() * 1e9),
			message: {
				message_id: Math.floor(Math.random() * 1e9),
				date: Math.floor(Date.now() / 1000),
				text,
				chat: { id: chatID, type: "private" },
				from: { id: fromID, is_bot: false, first_name: "Tester", username: "tester" }
			}
		};
	}

	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/help"));
	assert(sentMessages.some(message => String(message.text || "").includes("Command List")), "help replied");
	log.success("SELFCHECK", "help dispatch ok");

	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/balance"));
	assert(sentMessages.some(message => String(message.text || "").includes("50")), "balance replied with money");
	log.success("SELFCHECK", "balance dispatch ok");

	sentMessages.length = 0;
	await handleUpdate(messageUpdate("hello there"));
	const afterChat = await usersData.get("1001");
	assert(Number(afterChat.exp || 0) >= 1, "rank onChat incremented exp");
	log.success("SELFCHECK", "onChat exp ok");

	// Cooldown: second immediate daily should either succeed once then wait, or wait.
	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/daily"));
	const firstDaily = sentMessages.map(message => message.text || "").join("\n");
	assert(firstDaily.includes("received") || firstDaily.includes("already"), "daily replied");
	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/daily"));
	const secondDaily = sentMessages.map(message => message.text || "").join("\n");
	assert(secondDaily.includes("wait") || secondDaily.includes("already received"), "daily cooldown/already handled");
	log.success("SELFCHECK", "daily + cooldown ok");

	// onReply: /count all registers a reply handler; replying with page 1 re-sends the list.
	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/count all"));
	const countSent = sentMessages.find(message => String(message.text || "").includes("Message counts"));
	assert(countSent, "count list sent");
	sentMessages.length = 0;
	await handleUpdate({
		update_id: 9001,
		message: {
			message_id: 9101,
			date: Math.floor(Date.now() / 1000),
			text: "1",
			chat: { id: 1001, type: "private" },
			from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
			reply_to_message: {
				message_id: countSent.message_id,
				date: Math.floor(Date.now() / 1000),
				text: "Message counts",
				chat: { id: 1001, type: "private" },
				from: { id: 9999, is_bot: true, first_name: "TeleBot" }
			}
		}
	});
	assert(sentMessages.some(message => String(message.text || "").includes("Message counts")), "onReply re-sent count page");
	log.success("SELFCHECK", "onReply dispatch ok");

	// onReaction: /rules remove asks for a reaction confirm; reacting clears the rules.
	await threadsData.set("1001", ["Be kind"], "data.rules");
	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/rules remove"));
	const confirmSent = sentMessages.find(message => String(message.text || "").toLowerCase().includes("react to this message"));
	assert(confirmSent, "rules remove confirm sent");
	await handleUpdate({
		update_id: 9002,
		message_reaction: {
			chat: { id: 1001, type: "private" },
			message_id: confirmSent.message_id,
			user: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
			new_reaction: [{ type: "emoji", emoji: "👍" }],
			old_reaction: [],
			date: Math.floor(Date.now() / 1000)
		}
	});
	assert.strictEqual((await threadsData.get("1001", "data.rules", [])).length, 0, "onReaction cleared rules");
	log.success("SELFCHECK", "onReaction dispatch ok");

	// onCallback: /help pagination buttons edit the message in place.
	// (Skipping the initial /help send: it was already called above and is on cooldown.
	// Callback data routes by the "<command>:<payload>" prefix convention.)
	editedTexts.length = 0;
	await handleUpdate({
		update_id: 9003,
		callback_query: {
			id: "cb1",
			from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
			message: {
				message_id: 424242,
				date: Math.floor(Date.now() / 1000),
				chat: { id: 1001, type: "private" },
				text: "help"
			},
			data: "help:page:2"
		}
	});
	assert(editedTexts.some(text => String(text).includes("Page [2/")), "onCallback edited to page 2");
	log.success("SELFCHECK", "onCallback dispatch ok");

	// Service event: a new member joining triggers the welcome event.
	sentMessages.length = 0;
	await handleUpdate({
		update_id: 9004,
		message: {
			message_id: 9201,
			date: Math.floor(Date.now() / 1000),
			chat: { id: -100555, type: "supergroup", title: "Test Group" },
			from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
			new_chat_members: [{ id: 2001, is_bot: false, first_name: "Newbie" }]
		}
	});
	assert(sentMessages.some(message => String(message.text || "").includes("Hello") || String(message.text || "").includes("Welcome")), "welcome sent on join");
	log.success("SELFCHECK", "join event dispatch ok");

	// Edited messages dispatch without crashing.
	await handleUpdate({
		update_id: 9005,
		edited_message: {
			message_id: 9301,
			date: Math.floor(Date.now() / 1000),
			text: "/balance",
			chat: { id: 1001, type: "private" },
			from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" }
		}
	});
	log.success("SELFCHECK", "edited_message dispatch ok");

	// Markdown default: plain replies carry the configured parse_mode.
	sentParams.length = 0;
	await handleUpdate(messageUpdate("/tid"));
	assert(sentParams.some(params => params.parse_mode === "Markdown"), "markdown parse_mode applied by default");
	assert(sentMessages.some(message => String(message.text || "").startsWith("`")), "tid reply uses markdown code");
	log.success("SELFCHECK", "markdown default ok");

	// Markdown fallback: if Telegram rejects entities, the sender retries plain.
	failMarkdown = true;
	sentParams.length = 0;
	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/uid"));
	failMarkdown = false;
	assert(sentParams.some(params => !params.parse_mode), "markdown fallback resent plain");
	log.success("SELFCHECK", "markdown fallback ok");

	// Button confirm + verification: a stranger cannot confirm rules removal; the author can.
	global.client.countDown = {}; // simulate cooldown expiry
	await threadsData.set("1001", ["Be kind"], "data.rules");
	sentParams.length = 0;
	await handleUpdate(messageUpdate("/rules remove"));
	const rulesConfirmParams = sentParams.find(params => params.reply_markup?.inline_keyboard);
	assert(rulesConfirmParams, "rules confirm has buttons");
	const yesData = rulesConfirmParams.reply_markup.inline_keyboard[0].find(button => button.callback_data?.endsWith(":yes"))?.callback_data;
	assert(yesData, "rules yes button present");

	async function tapButton(data, userID) {
		await handleUpdate({
			update_id: Math.floor(Math.random() * 1e9),
			callback_query: {
				id: `cb-${userID}`,
				from: { id: userID, is_bot: false, first_name: "Tapper", username: "tapper" },
				message: { message_id: 424243, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "confirm" },
				data
			}
		});
	}

	await tapButton(yesData, 2002);
	assert.strictEqual((await threadsData.get("1001", "data.rules", [])).length, 1, "stranger tap denied");
	await tapButton(yesData, 1001);
	assert.strictEqual((await threadsData.get("1001", "data.rules", [])).length, 0, "author tap confirmed via button");
	log.success("SELFCHECK", "button confirm + verification ok");

	// Button pagination: /count all page buttons edit in place; strangers cannot paginate.
	global.client.countDown = {}; // simulate cooldown expiry
	sentParams.length = 0;
	editedTexts.length = 0;
	await handleUpdate(messageUpdate("/count all"));
	const countParams = sentParams.find(params => params.reply_markup?.inline_keyboard && String(params.text || "").includes("Message counts"));
	assert(countParams, "count list has buttons");
	const nextData = countParams.reply_markup.inline_keyboard[0].find(button => button.text?.includes("Next"))?.callback_data;
	assert(nextData, "count next button present");
	const editsBefore = editedTexts.length;
	await tapButton(nextData, 2002);
	assert.strictEqual(editedTexts.length, editsBefore, "stranger pagination denied");
	await tapButton(nextData, 1001);
	assert(editedTexts.length > editsBefore, "author pagination edited message");
	log.success("SELFCHECK", "button pagination ok");

	// Backlog skip: startup offset jumps past updates received while offline.
	const { resolveStartOffset } = require("../bot/login/login.js");
	await globalData.get("telegram-offset", "data", 0);
	await globalData.set("telegram-offset", 100, "data");
	const fakeApiWithBacklog = { getUpdates: async () => [{ update_id: 105 }] };
	assert.strictEqual(await resolveStartOffset(fakeApiWithBacklog), 106, "backlog jumped to latest+1");
	const fakeApiEmpty = { getUpdates: async () => [] };
	assert.strictEqual(await resolveStartOffset(fakeApiEmpty), 100, "no backlog keeps stored offset");
	global.TeleBot.config.optionsTelegram.skipBacklogOnStart = false;
	assert.strictEqual(await resolveStartOffset(fakeApiWithBacklog), 100, "backlog replay when skip disabled");
	delete global.TeleBot.config.optionsTelegram.skipBacklogOnStart;
	log.success("SELFCHECK", "backlog skip ok");

	// Restart flow: pending restart info edits the "restarting" message on load.
	const restartCmd = require("../scripts/cmds/restart.js");
	await globalData.get("restartInfo", "data", {});
	await globalData.set("restartInfo", { chatID: "1001", messageID: 555000111, at: Date.now() - 42000 }, "data");
	editedTexts.length = 0;
	await restartCmd.onLoad({ api, globalData });
	assert(editedTexts.some(text => String(text).includes("Bot restarted")), "restart edit sent on startup");
	assert.strictEqual(await globalData.get("restartInfo", "data", null), null, "restart info cleared");
	log.success("SELFCHECK", "restart edit ok");

	// Central command language fallback (languages/cmds/en.js): with the
	// command's own langs removed, getLang must fall back to the central text.
	const balanceCmd = global.TeleBot.commands.get("balance");
	const savedBalanceLangs = balanceCmd.langs;
	balanceCmd.langs = undefined;
	global.client.countDown = {};
	sentMessages.length = 0;
	await handleUpdate(messageUpdate("/balance"));
	balanceCmd.langs = savedBalanceLangs;
	assert(sentMessages.some(message => String(message.text || "").includes("coin(s)")), "central cmds lang fallback used");
	log.success("SELFCHECK", "central language fallback ok");

	// Spinner: with a TTY stderr the load spinner renders animation frames.
	{
		const writes = [];
		const originalWrite = process.stderr.write.bind(process.stderr);
		const originalIsTTY = process.stderr.isTTY;
		process.stderr.write = (chunk) => { writes.push(String(chunk)); return true; };
		process.stderr.isTTY = true;
		const spinner = require("../logger/loading.js").createLoadSpinner("Loading commands");
		spinner.set("3/65");
		await utils.sleep(300);
		spinner.stop();
		process.stderr.write = originalWrite;
		process.stderr.isTTY = originalIsTTY;
		assert(writes.some(text => /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/.test(text)), "spinner frames rendered");
		log.success("SELFCHECK", "load spinner ok");
	}

	// Detailed chat log: with logEvents.detailedChatLog on, updates log as raw JSON.
	{
		const logCalls = [];
		const originalInfo = global.utils.log.info;
		global.utils.log.info = (tag, msg) => logCalls.push(`${tag}: ${msg}`);
		global.TeleBot.config.logEvents = { detailedChatLog: true };
		global.client.countDown = {};
		await handleUpdate(messageUpdate("/tid"));
		global.TeleBot.config.logEvents = { disableAll: true };
		global.utils.log.info = originalInfo;
		assert(logCalls.some(call => call.startsWith("UPDATE RAW:") && call.includes('"update_id"')), "detailed chat log shows raw json");
		log.success("SELFCHECK", "detailed chat log ok");
	}

	// onlyadminbox (adboxonly): admin turns it on, non-admins are blocked, admin turns it off.
	{
		function groupMessage(text, fromID) {
			return {
				update_id: Math.floor(Math.random() * 1e9),
				message: {
					message_id: Math.floor(Math.random() * 1e9),
					date: Math.floor(Date.now() / 1000),
					text,
					chat: { id: -100777, type: "supergroup", title: "AdminBox Test" },
					from: { id: fromID, is_bot: false, first_name: "User" + fromID }
				}
			};
		}
		global.client.countDown = {};
		await handleUpdate(groupMessage("/onlyadminbox on", 1001));
		assert.strictEqual(await threadsData.get("-100777", "data.onlyAdminBox"), true, "adboxonly toggled on");
		sentMessages.length = 0;
		global.client.countDown = {};
		await handleUpdate(groupMessage("/uid", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("administrators only")), "non-admin blocked by adboxonly");
		global.client.countDown = {};
		await handleUpdate(groupMessage("/onlyadminbox off", 1001));
		assert.strictEqual(await threadsData.get("-100777", "data.onlyAdminBox"), false, "adboxonly toggled off");
		sentMessages.length = 0;
		global.client.countDown = {};
		await handleUpdate(groupMessage("/uid", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("2002")), "non-admin allowed again");
		log.success("SELFCHECK", "adboxonly flow ok");
	}

	// Rank card: SVG+sharp photo card is sent (text fallback if rendering fails).
	{
		photoCalls = 0;
		sentMessages.length = 0;
		global.client.countDown = {};
		await handleUpdate(messageUpdate("/rank"));
		assert(photoCalls >= 1, "rank SVG photo card sent");
		log.success("SELFCHECK", "rank card ok");
	}

	// Concurrency: a second update finishes while a slow first update is
	// still in flight (the login wrapper dispatches without awaiting).
	{
		global.client.countDown = {};
		slowNextSend = true;
		let firstDone = false;
		const first = handleUpdate(messageUpdate("/help")).then(() => { firstDone = true; });
		await handleUpdate(messageUpdate("/uid"));
		assert(!firstDone, "second update finished while first still processing");
		await first;
		log.success("SELFCHECK", "parallel dispatch ok");
	}

	// Kick sequence dedupe: service left message + chat_member kicked +
	// chat_member kicked->left (unban) must announce the leave exactly once.
	{
		const chat = { id: -100888, type: "supergroup", title: "Kick Test" };
		const kickedUser = { id: 2002, is_bot: false, first_name: "Samir" };
		const adminUser = { id: 1001, is_bot: false, first_name: "Tester", username: "tester" };
		const nowSec = Math.floor(Date.now() / 1000);
		const leaveCount = () => sentMessages.filter(message => String(message.text || "").includes("was removed from")).length;
		sentMessages.length = 0;
		await handleUpdate({
			update_id: 9101,
			message: { message_id: 9102, date: nowSec, chat, from: adminUser, left_chat_member: kickedUser }
		});
		await handleUpdate({
			update_id: 9103,
			chat_member: {
				chat,
				from: adminUser,
				date: nowSec,
				old_chat_member: { status: "member", user: kickedUser },
				new_chat_member: { status: "kicked", user: kickedUser }
			}
		});
		await handleUpdate({
			update_id: 9104,
			chat_member: {
				chat,
				from: adminUser,
				date: nowSec,
				old_chat_member: { status: "kicked", user: kickedUser },
				new_chat_member: { status: "left", user: kickedUser }
			}
		});
		assert.strictEqual(leaveCount(), 1, "exactly one leave announcement for kick sequence");
		log.success("SELFCHECK", "kick leave dedupe ok");
	}

	// admin (Goat logic): multi-target add/remove/list with config persistence.
	{
		const originalDirConfig = global.client.dirConfig;
		const originalAdmins = [...global.TeleBot.config.adminBot];
		global.client.dirConfig = "/tmp/opencode/config-admin-test.json";
		require("fs").writeFileSync(global.client.dirConfig, JSON.stringify(global.TeleBot.config, null, 2));
		try {
			global.client.countDown = {};
			sentMessages.length = 0;
			await handleUpdate(messageUpdate("/admin add 2002 2003"));
			assert(global.TeleBot.config.adminBot.includes("2002") && global.TeleBot.config.adminBot.includes("2003"), "admin add persists ids");
			assert(sentMessages.some(message => String(message.text || "").includes("Added admin role for 2 users")), "admin add reply");

			global.client.countDown = {};
			sentMessages.length = 0;
			await handleUpdate(messageUpdate("/admin add 2002"));
			assert(sentMessages.some(message => String(message.text || "").includes("already have admin role")), "admin already-admin reply");

			global.client.countDown = {};
			sentMessages.length = 0;
			await handleUpdate(messageUpdate("/admin list"));
			assert(sentMessages.some(message => String(message.text || "").includes("List of admins") && String(message.text || "").includes("(2002)")), "admin list reply");

			global.client.countDown = {};
			sentMessages.length = 0;
			await handleUpdate(messageUpdate("/admin remove 2003 9999"));
			assert(!global.TeleBot.config.adminBot.includes("2003"), "admin remove persists");
			assert(sentMessages.some(message => String(message.text || "").includes("Removed admin role of 1 users")), "admin remove reply");
			assert(sentMessages.some(message => String(message.text || "").includes("don't have admin role")), "admin not-admin reply");
			log.success("SELFCHECK", "admin goat logic ok");
		}
		finally {
			global.TeleBot.config.adminBot = originalAdmins;
			global.client.dirConfig = originalDirConfig;
			require("fs").unlinkSync("/tmp/opencode/config-admin-test.json");
		}
	}

	// Globalized languages: no command/event carries its own `langs` anymore;
	// every text resolves from languages/cmds|events/<lang>.js instead.
	{
		for (const command of global.TeleBot.commands.values())
			assert(!command.langs, `command ${command.config.name} still carries inline langs`);
		for (const command of global.TeleBot.eventCommands.values())
			assert(!command.langs, `event ${command.config.name} still carries inline langs`);
		const centralCmds = require("../languages/cmds/en.js");
		assert(centralCmds.help?.text?.commandNotFound, "central cmds en has help text");
		assert(centralCmds.balance?.text?.balance, "central cmds en has balance text");
		const centralEvents = require("../languages/events/en.js");
		assert(centralEvents.welcome?.text?.defaultWelcomeMessage, "central events en has welcome text");
		for (const lang of ["ne", "ko"]) {
			const central = require(`../languages/cmds/${lang}.js`);
			for (const name of Object.keys(centralCmds)) {
				assert(central[name], `${lang} central missing command ${name}`);
				for (const field of ["description", "guide"])
					if (centralCmds[name][field]) assert(central[name][field], `${lang} ${name} missing ${field}`);
				for (const key of Object.keys(centralCmds[name].text || {}))
					assert(central[name].text?.[key], `${lang} ${name}.${key} missing`);
			}
		}
		for (const command of global.TeleBot.commands.values())
			assert(!command.config.description && !command.config.guide, `command ${command.config.name} config still carries description/guide`);
		log.success("SELFCHECK", "globalized languages ok");
	}

	// avatar: file URL fetch failures degrade to a friendly reply, not a crash.
	{
		sentMessages.length = 0;
		global.client.countDown = {};
		await handleUpdate(messageUpdate("/avatar"));
		assert(
			photoCalls >= 1 || sentMessages.some(message => String(message.text || "").includes("no profile photo")),
			"avatar degraded gracefully"
		);
		log.success("SELFCHECK", "avatar fallback ok");
	}

	// Localized dispatch: help renders in the chat language (ne), start in ko.
	{
		await threadsData.set("1001", "ne", "data.lang");
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/help"));
		assert(sentMessages.some(message => String(message.text || "").includes("आदेशहरू")), "help renders Nepali");
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/help balance"));
		assert(sentMessages.some(message => String(message.text || "").includes("विवरण")), "help detail renders Nepali");

		await threadsData.set("1001", "ko", "data.lang");
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/start"));
		assert(sentMessages.some(message => String(message.text || "").includes("안녕하세요")), "start renders Korean");

		await threadsData.set("1001", "en", "data.lang");
		log.success("SELFCHECK", "localized dispatch ok");
	}

	// badwords: offending message is deleted, warning still delivered.
	{
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("this has spamword inside"));
		assert(sentMessages.some(message => String(message.text || "").includes("avoid using")), "badwords warning sent after delete");
		log.success("SELFCHECK", "badwords delete+warn ok");
	}

	// Sender fallback: replying to a deleted message retries without the reply link.
	{
		const { sendToChat } = require("../bot/telegram.js");
		deletedIds.add(424242);
		sentMessages.length = 0;
		await sendToChat(bot, 1001, "fallback hello", { reply_to_message_id: 424242 });
		assert(sentMessages.some(message => message.text === "fallback hello"), "sendToChat reply fallback");
		log.success("SELFCHECK", "reply fallback ok");
	}

	// Per-user language preference: personal > group (-g) > global; auto modes.
	{
		const groupMsg = (text, fromID) => ({
			update_id: Math.floor(Math.random() * 1e9),
			message: {
				message_id: Math.floor(Math.random() * 1e9),
				date: Math.floor(Date.now() / 1000),
				text,
				chat: { id: -100999, type: "supergroup", title: "Lang Test" },
				from: { id: fromID, is_bot: false, first_name: "User" + fromID }
			}
		});
		await usersData.set("1001", {}, "settings");
		await usersData.remove("2002").catch(() => { });

		global.client.countDown = {};
		await handleUpdate(messageUpdate("/setlang ne"));
		assert.strictEqual(await usersData.get("1001", "settings.lang"), "ne", "personal pref saved");
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/help"));
		assert(sentMessages.some(message => String(message.text || "").includes("नमस्ते")), "personal pref applied to help");

		global.client.countDown = {};
		await handleUpdate(groupMsg("/setlang ko -g", 1001));
		assert.strictEqual(await threadsData.get("-100999", "data.lang"), "ko", "group lang set");

		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(groupMsg("/help", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("안녕하세요")), "group lang applied to member");

		global.client.countDown = {};
		await handleUpdate(groupMsg("/setlang ne", 2002));
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(groupMsg("/help", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("नमस्ते")), "personal beats group");

		global.client.countDown = {};
		await handleUpdate(groupMsg("/setlang auto", 2002));
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(groupMsg("/help", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("안녕하세요")), "group applies after personal clear");

		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(groupMsg("/setlang ne -g", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("관리자")), "non-admin group set denied");

		global.client.countDown = {};
		await handleUpdate(groupMsg("/setlang auto -g", 1001));
		assert.strictEqual(await threadsData.get("-100999", "data.lang"), "auto", "group auto set");
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(groupMsg("/help", 2002));
		assert(sentMessages.some(message => String(message.text || "").includes("Here's My Command List")), "auto falls back to global");

		await usersData.set("1001", {}, "settings");
		await usersData.remove("2002").catch(() => { });
		await threadsData.remove("-100999").catch(() => { });
		log.success("SELFCHECK", "per-user language preference ok");
	}

	// Validator: a stranger tapping someone else's confirm button gets a
	// private alert popup and the action does not run.
	{
		await threadsData.set("1001", ["Be kind"], "data.rules");
		global.client.countDown = {};
		sentParams.length = 0;
		callbackAnswers.length = 0;
		await handleUpdate(messageUpdate("/rules remove"));
		const confirmParams = sentParams.find(params => params.reply_markup?.inline_keyboard);
		assert(confirmParams, "rules confirm buttons present");
		const yesData = confirmParams.reply_markup.inline_keyboard[0].find(button => String(button.callback_data).endsWith(":yes")).callback_data;
		await handleUpdate({
			update_id: Math.floor(Math.random() * 1e9),
			callback_query: {
				id: "cb-stranger-alert",
				from: { id: 2002, is_bot: false, first_name: "Stranger" },
				message: { message_id: 424244, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "confirm" },
				data: yesData
			}
		});
		assert.strictEqual((await threadsData.get("1001", "data.rules", [])).length, 1, "validator blocked stranger tap");
		assert(callbackAnswers.some(answer => answer.show_alert === true), "stranger got private alert popup");
		log.success("SELFCHECK", "button validator popup ok");
	}

	// Games: guessnumber multi — join via button, participant guesses work,
	// non-participant replies are blocked with a private DM.
	{
		global.client.countDown = {};
		sentMessages.length = 0;
		sentParams.length = 0;
		await handleUpdate(messageUpdate("/guessnumber 4 multi"));
		const gameMessage = sentMessages.find(message => String(message.text || "").includes("game started"));
		assert(gameMessage, "guessnumber game started");
		const joinParams = sentParams.find(params => params.reply_markup?.inline_keyboard?.flat().some(button => String(button.callback_data || "").startsWith("guessnumber:")));
		assert(joinParams, "guessnumber join button present");
		const joinData = joinParams.reply_markup.inline_keyboard.flat().find(button => String(button.callback_data).endsWith(":join")).callback_data;

		await handleUpdate({
			update_id: Math.floor(Math.random() * 1e9),
			callback_query: {
				id: "cb-join-2002",
				from: { id: 2002, is_bot: false, first_name: "Two" },
				message: { message_id: gameMessage.message_id, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "game" },
				data: joinData
			}
		});
		const gamesNow = await globalData.get("guessnumber-games", "data", {});
		const gameNow = Object.values(gamesNow)[0];
		assert(gameNow && gameNow.participants.map(String).includes("2002"), "participant joined guessnumber");

		const guessReply = (fromID, text) => ({
			update_id: Math.floor(Math.random() * 1e9),
			message: {
				message_id: Math.floor(Math.random() * 1e9),
				date: Math.floor(Date.now() / 1000),
				text,
				chat: { id: 1001, type: "private" },
				from: { id: fromID, is_bot: false, first_name: "User" + fromID },
				reply_to_message: {
					message_id: gameMessage.message_id,
					date: Math.floor(Date.now() / 1000),
					text: "game",
					chat: { id: 1001, type: "private" },
					from: { id: 9999, is_bot: true, first_name: "TeleBot" }
				}
			}
		});

		sentMessages.length = 0;
		await handleUpdate(guessReply(2002, "1234"));
		assert(sentMessages.some(message => String(message.text || "").includes("Hint:") || String(message.text || "").includes("guessed")), "participant guess processed");

		sentMessages.length = 0;
		sentParams.length = 0;
		await handleUpdate(guessReply(3003, "1234"));
		assert(!sentMessages.some(message => String(message.text || "").includes("Hint:")), "non-participant guess blocked in chat");
		assert(sentParams.some(params => Number(params.chat_id) === 3003), "non-participant got private DM popup");

		await globalData.remove("guessnumber-games").catch(() => { });
		await globalData.remove("guessnumber-ranking").catch(() => { });
		log.success("SELFCHECK", "guessnumber participants ok");
	}

	// weather: detailed card (photo) or detailed text report.
	{
		global.client.countDown = {};
		photoCalls = 0;
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/weather Kathmandu"));
		assert(
			photoCalls >= 1 || sentMessages.some(message => String(message.text || "").includes("°C") || String(message.text || "").includes("Couldn't get the weather")),
			"weather detailed reply sent"
		);
		log.success("SELFCHECK", "weather card ok");
	}

	// DB flush race: concurrent writes/flushes must not ENOENT or corrupt JSON.
	{
		await Promise.all(Array.from({ length: 10 }, (_, i) => usersData.set("1001", { money: i }, "money")));
		global.db.database.flush();
		global.db.database.flush("users");
		const parsed = JSON.parse(require("fs").readFileSync(path.join(__dirname, "..", "database", "data", "usersData.json"), "utf-8"));
		assert(Array.isArray(parsed), "usersData.json valid after concurrent flushes");
		log.success("SELFCHECK", "db flush race ok");
	}

	// emojimean: clean sectioned text (live emojiall scrape).
	{
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/emojimean 😀"));
		const replyText = sentMessages.map(message => String(message.text || "")).join("\n");
		assert(
			replyText.includes("First meaning") && !replyText.includes("undefined"),
			"emojimean sectioned reply"
		);
		log.success("SELFCHECK", "emojimean formatting ok");
	}

	// SyntaxError includes the command guide (not just the command name).
	{
		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/event"));
		assert(sentMessages.some(message => String(message.text || "").includes("Syntax error") && String(message.text || "").includes("/event load")), "event syntax error includes guide");

		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/admin bogus"));
		assert(sentMessages.some(message => String(message.text || "").includes("Syntax error") && String(message.text || "").includes("/admin [add")), "admin syntax error includes guide");
		log.success("SELFCHECK", "syntax error guide ok");
	}

	// gpt: model selector buttons + tap saves choice; chat roundtrip executes.
	{
		global.client.countDown = {};
		sentMessages.length = 0;
		sentParams.length = 0;
		await handleUpdate(messageUpdate("/gpt model"));
		const listMessage = sentMessages.find(message => String(message.text || "").includes("Choose a model"));
		assert(listMessage, "gpt model list sent");
		const modelParams = sentParams.find(params => params.reply_markup?.inline_keyboard?.flat().some(button => String(button.callback_data || "").startsWith("duckai-model:")));
		assert(modelParams, "gpt model buttons present");
		const pickButton = modelParams.reply_markup.inline_keyboard.flat()[1];
		await handleUpdate({
			update_id: Math.floor(Math.random() * 1e9),
			callback_query: {
				id: "cb-gpt-model",
				from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
				message: { message_id: listMessage.message_id, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "models" },
				data: pickButton.callback_data
			}
		});
		const savedModel = await globalData.get("duckai-model-1001", "data", "");
		assert(savedModel && savedModel.length > 0, "gpt model choice saved");

		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/duckai Say hi in one word"));
		const joined = sentMessages.map(message => String(message.text || "")).join("\n");
		assert(joined.includes("🤖") || joined.includes("rate-limited") || joined.includes("failed"), "gpt chat path executed");

		await globalData.remove("duckai-model-1001").catch(() => { });
		await globalData.remove("duckai-history-1001").catch(() => { });
		log.success("SELFCHECK", "gpt api ok");
	}

	// Backend-backed commands: patro/apiinfo edit their progress
	// message with live API results.
	{
		global.client.countDown = {};
		editedTexts.length = 0;
		await handleUpdate(messageUpdate("/patro"));
		assert(editedTexts.some(text => String(text).includes("208")), "patro edited result with BS date");

		global.client.countDown = {};
		editedTexts.length = 0;
		await handleUpdate(messageUpdate("/apiinfo"));
		assert(editedTexts.length >= 1, "apiinfo edited progress message");
		log.success("SELFCHECK", "backend commands ok");
	}

	// ss/wiki/quiz/translate (TeleBot-V2 ports): live dispatch smoke tests.
	{
		global.client.countDown = {};
		photoCalls = 0;
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/ss https://example.com"));
		assert(photoCalls >= 1, "ss photo sent");

		global.client.countDown = {};
		editedTexts.length = 0;
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/wiki Kathmandu"));
		assert(
			editedTexts.some(text => String(text).includes("Kathmandu")) ||
			sentMessages.some(message => String(message.text || "").includes("Kathmandu")),
			"wiki result delivered"
		);

		global.client.countDown = {};
		sentMessages.length = 0;
		sentParams.length = 0;
		editedTexts.length = 0;
		await handleUpdate(messageUpdate("/quiz"));
		const quizParams = sentParams.find(params => params.reply_markup?.inline_keyboard?.flat().some(button => String(button.callback_data || "").startsWith("quiz:")));
		assert(quizParams, "quiz buttons present");
		const quizMessage = sentMessages.find(message => String(message.text || "").includes("[A]."));
		assert(quizMessage, "quiz question sent");
		for (const button of quizParams.reply_markup.inline_keyboard.flat()) {
			await handleUpdate({
				update_id: Math.floor(Math.random() * 1e9),
				callback_query: {
					id: "cb-quiz-" + button.callback_data,
					from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
					message: { message_id: quizMessage.message_id, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "quiz" },
					data: button.callback_data
				}
			});
			if (editedTexts.length) break;
		}
		assert(editedTexts.length >= 1, "quiz answer edited result");

		global.client.countDown = {};
		sentMessages.length = 0;
		sentParams.length = 0;
		editedTexts.length = 0;
		await handleUpdate(messageUpdate("/translate ne hello world"));
		const translateParams = editedParams.find(params => params.reply_markup?.inline_keyboard?.flat().some(button => String(button.callback_data || "").startsWith("translate:")))
			|| sentParams.find(params => params.reply_markup?.inline_keyboard?.flat().some(button => String(button.callback_data || "").startsWith("translate:")));
		assert(translateParams, "translate switch buttons present");
		const koButton = translateParams.reply_markup.inline_keyboard.flat().find(button => String(button.callback_data).endsWith(":ko"));
		await handleUpdate({
			update_id: Math.floor(Math.random() * 1e9),
			callback_query: {
				id: "cb-translate-ko",
				from: { id: 1001, is_bot: false, first_name: "Tester", username: "tester" },
				message: { message_id: 424250, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "translate" },
				data: koButton.callback_data
			}
		});
		assert(editedTexts.length >= 1, "translate switch re-edited result");
		log.success("SELFCHECK", "v2 ports ok");
	}

	// sorthelp modes (V2): /sorthelp buttons switch help between Name
	// pagination and Category list, per chat.
	{
		const tapSorthelp = async (fromID, suffix) => {
			const params = sentParams.find(p => p.reply_markup?.inline_keyboard?.flat().some(b => String(b.callback_data || "").endsWith(":" + suffix)));
			assert(params, `sorthelp ${suffix} button present`);
			const data = params.reply_markup.inline_keyboard.flat().find(b => String(b.callback_data).endsWith(":" + suffix)).callback_data;
			await handleUpdate({
				update_id: Math.floor(Math.random() * 1e9),
				callback_query: {
					id: "cb-sorthelp-" + fromID,
					from: { id: fromID, is_bot: false, first_name: "User" + fromID },
					message: { message_id: 424245, date: Math.floor(Date.now() / 1000), chat: { id: 1001, type: "private" }, text: "choose" },
					data
				}
			});
		};

		global.client.countDown = {};
		sentParams.length = 0;
		callbackAnswers.length = 0;
		await handleUpdate(messageUpdate("/sorthelp"));
		await tapSorthelp(2002, "toggle");
		assert.strictEqual(await threadsData.get("1001", "data.sorthelp", false), false, "stranger cannot switch sort mode");
		assert(callbackAnswers.some(answer => answer.show_alert === true), "stranger got alert popup");
		await tapSorthelp(1001, "toggle");
		assert.strictEqual(await threadsData.get("1001", "data.sorthelp", false), true, "sort mode switched to category");

		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/help"));
		assert(sentMessages.some(message => String(message.text || "").includes("❨") && String(message.text || "").includes("Total Commands")), "help category mode renders");

		global.client.countDown = {};
		sentParams.length = 0;
		await handleUpdate(messageUpdate("/sorthelp"));
		await tapSorthelp(1001, "toggle");
		assert.strictEqual(await threadsData.get("1001", "data.sorthelp", false), false, "sort mode back to name");

		global.client.countDown = {};
		sentMessages.length = 0;
		await handleUpdate(messageUpdate("/help"));
		assert(sentMessages.some(message => String(message.text || "").includes("[1].")), "help name mode renders numbered list");
		log.success("SELFCHECK", "sorthelp modes ok");
	}

	// Clean up test records so the live database stays pristine.
	await usersData.remove("1001").catch(() => { });
	await threadsData.remove("1001").catch(() => { });
	await threadsData.remove("-100555").catch(() => { });
	await threadsData.remove("-100777").catch(() => { });
	await threadsData.remove("-100888").catch(() => { });
	await globalData.remove("telegram-offset").catch(() => { });
	await globalData.remove("restartInfo").catch(() => { });
	await global.db.database?.flush?.();
	console.log("\n✅ TeleBot-V3 selfcheck passed");
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
