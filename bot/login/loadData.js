const path = require("path");
const log = require("../../logger/log.js");
const logColor = require("../../logger/logColor.js");
const { createLine } = log;

module.exports = async function (api) {
	logColor("#f5ab00", createLine("DATABASE"));
	const loadController = require(path.join(__dirname, "..", "..", "database", "controller", "index.js"));
	const controller = await loadController(api);
	if (global.TeleBot?.config?.database?.autoSyncWhenStart) {
		log.info("DATABASE", "Auto-sync enabled, refreshing known chats...");
		for (const thread of [...global.db.allThreadData]) {
			try {
				await controller.threadsData.refreshInfo(thread.threadID);
			}
			catch (error) {
				log.err("DATABASE", `Can't refresh ${thread.threadID}`, error);
			}
		}
		log.success("DATABASE", "Auto-sync finished");
	}
	return controller;
};
