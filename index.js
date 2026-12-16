const { spawn } = require("child_process");
const log = require("./logger/log.js");

let startedAt = Date.now();
let rapidRestarts = 0;

function start() {
	startedAt = Date.now();
	const child = spawn(process.execPath, ["TeleBot.js"], {
		cwd: __dirname,
		stdio: "inherit"
	});
	child.on("close", (code) => {
		if (code != 2) return;
		const uptime = Date.now() - startedAt;
		// Back off when the child keeps exiting immediately, so a bad
		// config/code state cannot spin this wrapper in a tight loop.
		if (uptime < 5000) rapidRestarts++;
		else rapidRestarts = 0;
		const delay = rapidRestarts >= 5 ? 10000 : Math.min(10000, 1000 * Math.max(1, rapidRestarts));
		log.info("RESTART", `Restarting bot in ${delay}ms...`);
		setTimeout(start, delay);
	});
}

start();
