const { colors } = require('../func/colors.js');
const moment = require("moment-timezone");
const characters = '';

function getTimeZone() {
	return global.TeleBot?.config?.timeZone || "UTC";
}

const getCurrentTime = () => colors.gray(moment().tz(getTimeZone()).format('HH:mm:ss DD/MM/YYYY'));

function logError(prefix, message) {
	if (message === undefined) {
		message = prefix;
		prefix = "ERROR";
	}
	process.stderr.write(`\r${`${getCurrentTime()} ${colors.redBright(`${characters} ${prefix}:`)} ${message}`}`);
}

module.exports = {
	err: logError,
	error: logError,
	warn: function (prefix, message) {
		if (message === undefined) {
			message = prefix;
			prefix = "WARN";
		}
		process.stderr.write(`\r${`${getCurrentTime()} ${colors.yellowBright(`${characters} ${prefix}:`)} ${message}`}`);
	},
	info: function (prefix, message) {
		if (message === undefined) {
			message = prefix;
			prefix = "INFO";
		}
		process.stderr.write(`\r${`${getCurrentTime()} ${colors.greenBright(`${characters} ${prefix}:`)} ${message}`}`);
	},
	succes: function (prefix, message) {
		if (message === undefined) {
			message = prefix;
			prefix = "SUCCES";
		}
		process.stderr.write(`\r${`${getCurrentTime()} ${colors.cyanBright(`${characters} ${prefix}:`)} ${message}`}`);
	},
	success: function (prefix, message) {
		if (message === undefined) {
			message = prefix;
			prefix = "SUCCES";
		}
		process.stderr.write(`\r${`${getCurrentTime()} ${colors.cyanBright(`${characters} ${prefix}:`)} ${message}`}`);
	},
	master: function (prefix, message) {
		if (message === undefined) {
			message = prefix;
			prefix = "MASTER";
		}
		process.stderr.write(`\r${`${getCurrentTime()} ${colors.hex("#eb6734", `${characters} ${prefix}:`)} ${message}`}`);
	}
};

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

// Spinning-ring progress indicator for console loading (ora-style).
// No-ops when stderr is not a TTY so piped logs stay clean.
function createLoadSpinner(label) {
	if (!process.stderr.isTTY) {
		return {
			set() { },
			clearLine() { },
			stop() { }
		};
	}
	let frame = 0;
	let suffix = "";
	function render() {
		process.stderr.write(`\r\x1b[36m${SPINNER_FRAMES[frame % SPINNER_FRAMES.length]}\x1b[0m ${label}${suffix ? ` ${suffix}` : ""}`);
	}
	render();
	const timer = setInterval(() => {
		frame++;
		render();
	}, 60);
	return {
		set(text) {
			suffix = text;
			frame++;
			render();
		},
		clearLine() {
			process.stderr.write("\r\x1b[K");
		},
		stop() {
			clearInterval(timer);
			process.stderr.write("\r\x1b[K");
		}
	};
}

module.exports.createLoadSpinner = createLoadSpinner;
