const { splitPage, InlineKeyboardBuilder } = require("../../utils.js");

const DIVIDER_WIDE = "━━━━━━━━━━━━━━━━━━━━━━";
const DIVIDER_MID = "━━━━━━━━━━  ❖  ━━━━━━━━━━";
const DIVIDER_SHORT = "━━━━━━━━━━━━━";

function pageKeyboard(current, totalPage, getLang) {
	return new InlineKeyboardBuilder()
		.text(getLang("btnPrev"), `help:page:${Math.max(1, current - 1)}`)
		.text(`${current}/${totalPage}`, "help:noop")
		.text(getLang("btnNext"), `help:page:${Math.min(totalPage, current + 1)}`)
		.build();
}

function roleText(role, getLang) {
	if (typeof role == "object" && role != null) role = role.onStart ?? 0;
	if (role == 2) return getLang("role2");
	if (role == 1) return getLang("role1");
	return getLang("role0");
}

function centralEntry(name, langCode) {
	if (!/^[a-z]{2}$/.test(String(langCode))) return {};
	try {
		return require("../../languages/cmds/" + langCode + ".js")?.[name] || {};
	}
	catch {
		return {};
	}
}

function centralAll(langCode) {
	if (!/^[a-z]{2}$/.test(String(langCode))) return {};
	try {
		return require("../../languages/cmds/" + langCode + ".js") || {};
	}
	catch {
		return {};
	}
}

function categoryLabel(category, langCode) {
	const categories = centralAll(langCode)?.__categories || centralAll("en")?.__categories || {};
	return categories[category] || category;
}

function descriptionOf(command, langCode = "en") {
	const central = centralEntry(command.config.name, langCode);
	if (typeof central.description == "string" && central.description) return central.description;
	if (langCode !== "en") {
		const centralEn = centralEntry(command.config.name, "en");
		if (typeof centralEn.description == "string" && centralEn.description) return centralEn.description;
	}
	const description = command.config.description;
	if (!description) return "";
	if (typeof description == "string") return description;
	return description[langCode] || description.en || "";
}

function guideOf(command, langCode = "en") {
	const central = centralEntry(command.config.name, langCode);
	if (typeof central.guide == "string" && central.guide) return central.guide;
	if (langCode !== "en") {
		const centralEn = centralEntry(command.config.name, "en");
		if (typeof centralEn.guide == "string" && centralEn.guide) return centralEn.guide;
	}
	const guide = command.config.guide;
	if (!guide) return "";
	if (typeof guide == "string") return guide;
	return guide[langCode] || guide.en || "";
}

function replaceGuide(text, prefix, commandName) {
	return String(text || "")
		.replace(/\{(?:p|prefix)\}/g, prefix)
		.replace(/\{(?:n|name)\}/g, commandName)
		.replace(/\{pn\}/g, `${prefix}${commandName}`);
}

function copyrightMark() {
	return global.TeleBot?.config?.copyrightMark || "[ 🤖 | TeleBot-V3 ]";
}

function categorizedList(TeleBot, prefix, getLang, langCode, firstName) {
	const byCategory = new Map();
	for (const command of TeleBot.commands.values()) {
		const category = command.config.category || "misc";
		if (!byCategory.has(category)) byCategory.set(category, []);
		byCategory.get(category).push(command.config.name);
	}
	let text = `${getLang("helloLine", firstName)}\n\n`;
	for (const [category, names] of [...byCategory.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
		text += `╭──────❨ ${categoryLabel(category, langCode)} ❩\n`;
		for (const name of names) text += `├ ${prefix}${name}\n`;
		text += `╰──────────────●\n`;
	}
	text += `${getLang("totalCommands", TeleBot.commands.size)}\n`;
	text += copyrightMark();
	return text;
}

function pagedList(commands, page, perPage = 15) {
	const data = splitPage(commands, perPage);
	const totalPage = data.totalPage;
	const current = Math.min(Math.max(1, page || 1), totalPage);
	const items = data.allPage[current - 1] || [];
	return { data, current, totalPage, items };
}

function describeCommand(command, prefix, langCode, getLang) {
	const name = command.config.name;
	const aliases = command.config.aliases || [];
	const guide = replaceGuide(guideOf(command, langCode), prefix, name);
	return [
		DIVIDER_WIDE,
		getLang("nameLineV2", `${prefix}${name}`),
		DIVIDER_WIDE,
		getLang("descLineV2", descriptionOf(command, langCode) || getLang("noDescription")),
		getLang("aliasesLineV2", aliases.length ? aliases.map(alias => `${prefix}${alias}`).join(", ") : getLang("doNotHave")),
		getLang("categoryLineV2", categoryLabel(command.config.category || "misc", langCode)),
		getLang("versionLineV2", command.config.version || "1.0.0"),
		getLang("permissionLine", roleText(command.config.role, getLang)),
		getLang("timeLine", command.config.countDown ?? 1),
		getLang("authorLineV2", command.config.author || getLang("unknownAuthor")),
		DIVIDER_MID,
		getLang("usageGuideLabel"),
		guide || `${prefix}${name}`,
		DIVIDER_MID,
		getLang("notesLabel"),
		getLang("noteChangeV2"),
		getLang("noteChooseV2")
	].join("\n");
}

function pagedText({ commands, current, totalPage, items, prefix, langCode, getLang, firstName }) {
	const start = (current - 1) * 15;
	let text = `${getLang("helloLine", firstName)}\n\n${DIVIDER_WIDE}`;
	items.forEach((command, index) => {
		text += `\n[${start + index + 1}]. ${prefix}${command.config.name} - ${descriptionOf(command, langCode)}\n`;
	});
	text += `\n${DIVIDER_WIDE}\n${getLang("pageLine", current, totalPage)}\n`;
	text += `${getLang("currentlyHas", commands.length)}\n`;
	text += `${getLang("typePage", prefix)}\n`;
	text += `${getLang("typeCommand", prefix)}\n`;
	text += `${DIVIDER_WIDE}\n${copyrightMark()}`;
	void DIVIDER_SHORT;
	return text;
}

module.exports = {
	config: {
		name: "help",
		aliases: ["h"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "info",
		priority: 1
	},


	onStart: async function ({ args, message, prefix, TeleBot, getLang, event, langCode, threadsData }) {
		const lang = langCode || "en";
		const commands = [...TeleBot.commands.values()].sort((a, b) => a.config.name.localeCompare(b.config.name));
		const firstArg = (args[0] || "").toLowerCase();
		const detailArg = (args[1] || "").toLowerCase();
		const firstName = event.userInfo?.firstName || event.userInfo?.name || "there";
		const sortByCategory = (await threadsData.get(event.threadID, "data.sorthelp", false).catch(() => false)) === true;

		if (firstArg) {
			const pageNumber = Number.parseInt(firstArg, 10);
			if (!Number.isNaN(pageNumber) && String(pageNumber) === firstArg) {
				const { current, totalPage, items } = pagedList(commands, pageNumber);
				if (pageNumber < 1 || pageNumber > totalPage)
					return message.reply(getLang("pageNotFound", pageNumber));
				const text = pagedText({ commands, current, totalPage, items, prefix, langCode: lang, getLang, firstName });
				return message.reply(text, { reply_markup: pageKeyboard(current, totalPage, getLang) });
			}

			const commandName = firstArg;
			const command = TeleBot.commands.get(commandName) || TeleBot.commands.get(TeleBot.aliases.get(commandName));
			if (!command)
				return message.reply(getLang("commandNotFound", commandName));

			const aliases = command.config.aliases || [];
			const role = typeof command.config.role == "object" ? command.config.role?.onStart ?? 0 : command.config.role ?? 0;
			if (["-u", "usage", "-g", "guide"].includes(detailArg)) {
				const guide = replaceGuide(guideOf(command, lang), prefix, command.config.name);
				return message.reply(`${getLang("usageTitle")}\n│${guide || `${prefix}${command.config.name}`}\n${getLang("sectionClose")}`);
			}
			if (["-i", "info"].includes(detailArg)) {
				return message.reply([
					getLang("infoTitle"),
					getLang("nameLine", `${prefix}${command.config.name}`),
					getLang("descLine", descriptionOf(command, lang) || getLang("noDescription")),
					getLang("aliasesLine", aliases.length ? aliases.join(", ") : getLang("doNotHave")),
					getLang("versionLine", command.config.version || "1.0.0"),
					getLang("roleLine", roleText(role, getLang)),
					getLang("cooldownLine", command.config.countDown ?? 1),
					getLang("authorLine", command.config.author || getLang("unknownAuthor")),
					getLang("categoryLine", categoryLabel(command.config.category || "misc", lang)),
					getLang("sectionClose")
				].join("\n"));
			}
			if (["-r", "role"].includes(detailArg)) {
				return message.reply(`${getLang("roleTitle")}\n│ ${roleText(role, getLang)}\n${getLang("sectionClose")}`);
			}
			if (["-a", "alias"].includes(detailArg)) {
				return message.reply(`${getLang("aliasTitle")}\n│ ${aliases.length ? aliases.join(", ") : getLang("doNotHave")}\n${getLang("sectionClose")}`);
			}
			return message.reply(describeCommand(command, prefix, lang, getLang), {
				reply_markup: new InlineKeyboardBuilder().text(getLang("btnBack"), "help:page:1").build()
			});
		}

		if (sortByCategory)
			return message.reply(categorizedList(TeleBot, prefix, getLang, lang, firstName));

		const { current, totalPage, items } = pagedList(commands, 1);
		const text = pagedText({ commands, current, totalPage, items, prefix, langCode: lang, getLang, firstName });
		return message.reply(text, { reply_markup: pageKeyboard(current, totalPage, getLang) });
	},

	onCallback: async function ({ Callback, api, event, prefix, getLang, langCode }) {
		const data = String(event.data || "");
		if (!data.startsWith("help:page:")) return;
		const page = Number.parseInt(data.split(":")[2], 10);
		const lang = langCode || "en";
		const firstName = event.userInfo?.firstName || event.userInfo?.name || "there";
		const TeleBot = global.TeleBot;
		const commands = [...TeleBot.commands.values()].sort((a, b) => a.config.name.localeCompare(b.config.name));
		const { current, totalPage, items } = pagedList(commands, page);
		const text = pagedText({ commands, current, totalPage, items, prefix, langCode: lang, getLang, firstName });
		try {
			await api.editMessageText(event.threadID, event.messageID, text, {
				reply_markup: pageKeyboard(current, totalPage, getLang)
			});
		}
		catch { }
		void Callback;
	}
};
