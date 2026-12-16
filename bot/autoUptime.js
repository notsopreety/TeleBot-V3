const axios = require("axios");
const log = require("../logger/log.js");
const { getText } = require("../utils.js");

const config = global.TeleBot?.config || {};
if (!config.autoUptime?.enable) return;

const port = config.dashBoard?.port || (!isNaN(config.serverUptime?.port) && config.serverUptime.port) || 3001;
let url = config.autoUptime.url || "";
if (!url) {
	if (process.env.REPL_SLUG && process.env.REPL_OWNER) url = `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
	else if (process.env.PROJECT_DOMAIN) url = `https://${process.env.PROJECT_DOMAIN}.glitch.me`;
	else url = `http://localhost:${port}`;
}
if (url.startsWith("https://localhost")) url = url.replace("https", "http");
if (!url.endsWith("/uptime")) url = `${url.replace(/\/$/, "")}/uptime`;

let online = false;
async function ping() {
	try {
		await axios.get(url, { timeout: 15000 });
		if (!online) {
			online = true;
			log.success("UPTIME", "Bot is online");
		}
	}
	catch (error) {
		if (online) log.err("UPTIME", "Uptime ping failed", error);
		online = false;
	}
}

const interval = Math.max(10, Number(config.autoUptime.timeInterval || 180)) * 1000;
setTimeout(() => {
	ping();
	setInterval(ping, interval);
}, interval);
log.info("AUTO UPTIME", getText("autoUptime", "autoUptimeTurnedOn", url));
