const { colors } = require('../func/colors.js');
const moment = require("moment-timezone");
const characters = '';

function getTimeZone() {
	return global.TeleBot?.config?.timeZone || "UTC";
}

const getCurrentTime = () => colors.gray(moment().tz(getTimeZone()).format("HH:mm:ss DD/MM/YYYY"));

function printExtra(prefix, colorFn, extras) {
	for (let err of extras) {
		if (typeof err == "object" && err != null && !err.stack)
			err = JSON.stringify(err, null, 2);
		console.log(`${getCurrentTime()} ${colorFn(`${characters} ${prefix}:`)}`, err);
	}
}

function logError(prefix, message) {
	if (message === undefined) {
		message = prefix;
		prefix = "ERROR";
	}
	console.log(`${getCurrentTime()} ${colors.redBright(`${characters} ${prefix}:`)}`, message);
	const error = Object.values(arguments).slice(2);
	printExtra(prefix, colors.redBright, error);
}

function makeLevel(defaultPrefix, colorFn) {
	return function (prefix, message) {
		if (message === undefined) {
			message = prefix;
			prefix = defaultPrefix;
		}
		console.log(`${getCurrentTime()} ${colorFn(`${characters} ${prefix}:`)}`, message);
		const extra = Object.values(arguments).slice(2);
		if (extra.length) printExtra(prefix, colorFn, extra);
	};
}

function createLine(content, isMaxWidth = false) {
	const columns = process.stdout.columns || 80;
	let widthConsole = columns;
	if (widthConsole > 50)
		widthConsole = 50;

	if (!content)
		return Array(isMaxWidth ? columns : widthConsole).fill("─").join("");
	else {
		content = ` ${content.trim()} `;
		const lengthContent = content.length;
		const lengthLine = isMaxWidth ? columns - lengthContent : widthConsole - lengthContent;
		let left = Math.floor(lengthLine / 2);
		if (left < 0 || isNaN(left))
			left = 0;
		const lineOne = Array(left).fill("─").join("");
		return lineOne + content + lineOne;
	}
}

const log = {
	err: logError,
	error: logError,
	warn: makeLevel("WARN", colors.yellowBright),
	info: makeLevel("INFO", colors.greenBright),
	success: makeLevel("SUCCES", colors.cyanBright),
	succes: makeLevel("SUCCES", colors.cyanBright),
	master: makeLevel("MASTER", (text) => colors.hex("#eb6734", text)),
	dev: (...args) => {
		if (["development", "production"].includes(process.env.NODE_ENV) == false)
			return;
		try {
			throw new Error();
		}
		catch (err) {
			const at = err.stack.split('\n')[2];
			let position = at.slice(at.indexOf(process.cwd()) + process.cwd().length + 1);
			position.endsWith(')') ? position = position.slice(0, -1) : null;
			console.log(`\x1b[36m${position} =>\x1b[0m`, ...args);
		}
	},
	raw: (...args) => console.log(...args)
};
log.debug = log.dev;

module.exports = log;
module.exports.colors = colors;
module.exports.createLine = createLine;
