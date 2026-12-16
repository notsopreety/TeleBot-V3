const log = require("../logger/log.js");

module.exports = async function custom({ api }) {
	// Put startup hooks here. This runs once after commands are loaded.
	log.info("CUSTOM", "bot/custom.js loaded");
	void api;
};
