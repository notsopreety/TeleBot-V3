const checkUrlRegex = /https?:\/\/.*\.(?:png|jpg|jpeg|gif)/i;
const regExColor = /#([0-9a-f]{6})|rgb\((\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\)|rgba\((\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3}),\s*(\d+\.?\d*)\)/gi;

const KEY_MAP = {
	maincolor: "main_color",
	background: "main_color",
	bg: "main_color",
	subcolor: "sub_color",
	linecolor: "line_color",
	progresscolor: "exp_color",
	expbarcolor: "expNextLevel_color",
	alphasubcolor: "alpha_subcard",
	alphasubcard: "alpha_subcard",
	textcolor: "text_color",
	namecolor: "name_color",
	rankcolor: "rank_color",
	levelcolor: "level_color",
	lvcolor: "level_color",
	expcolor: "exp_text_color"
};

const supportImage = ["maincolor", "background", "bg", "subcolor", "expbarcolor", "progresscolor", "linecolor"];
const notSupportImage = ["textcolor", "namecolor", "expcolor", "rankcolor", "levelcolor", "lvcolor"];

module.exports = {
	config: {
		name: "customrankcard",
		aliases: ["crc", "customrank"],
		version: "1.12",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "rank",
	},


	onStart: async function ({ message, threadsData, event, args, getLang, usersData, envCommands, api, commandName }) {
		if (!args[0])
			return message.SyntaxError();

		const customRankCard = { ...(await threadsData.get(event.threadID, "data.customRankCard", {})) };
		const key = String(args[0]).toLowerCase();
		let value = args.slice(1).join(" ");

		async function saveAndPreview() {
			await threadsData.set(event.threadID, customRankCard, "data.customRankCard");
			try {
				const makeRankCard = global.client.makeRankCard;
				if (typeof makeRankCard != "function") throw new Error("Rank card builder unavailable");
				const buffer = await makeRankCard(event.senderID, usersData, threadsData, event.threadID, envCommands["rank"]?.deltaNext || 5, api);
				return message.reply({
					body: getLang("success"),
					attachment: [{ type: "photo", buffer, filename: "rankcard.png" }]
				});
			}
			catch (error) {
				return message.reply(getLang("success"));
			}
		}

		if ([...notSupportImage, ...supportImage].includes(key)) {
			const attachments = [
				...(event.attachments || []).filter(item => ["photo", "animation"].includes(item.type)),
				...((event.messageReply?.attachments || []).filter(item => ["photo", "animation"].includes(item.type)))
			];
			const anyAttachment = [...(event.attachments || []), ...(event.messageReply?.attachments || [])];

			if (value != "reset") {
				if (/^https?:\/\//.test(value)) {
					const matchUrl = value.match(checkUrlRegex);
					if (!matchUrl)
						return message.reply(getLang("invalidImage"));
					value = matchUrl[0];
				}
				else if (attachments.length > 0) {
					value = await api.getFileLink(attachments[0].file_id);
				}
				else if (anyAttachment.length > 0) {
					return message.reply(getLang("invalidAttachment"));
				}
				else {
					const colors = value.match(regExColor);
					if (!colors)
						return message.reply(getLang("invalidColor"));
					value = colors.length == 1 ? colors[0] : colors;
				}
			}

			if (value != "reset" && notSupportImage.includes(key) && typeof value == "string" && value.startsWith("http"))
				return message.reply(getLang("notSupportImage", key));

			const dataKey = KEY_MAP[key];
			if (value == "reset") delete customRankCard[dataKey];
			else customRankCard[dataKey] = value;
			return saveAndPreview();
		}
		else if (["alphasubcolor", "alphasubcard"].includes(key)) {
			const alpha = parseFloat(value);
			if (isNaN(alpha) || alpha < 0 || alpha > 1)
				return message.reply(getLang("invalidAlpha"));
			customRankCard.alpha_subcard = alpha;
			return saveAndPreview();
		}
		else if (key == "reset") {
			await threadsData.set(event.threadID, {}, "data.customRankCard");
			return message.reply(getLang("reseted"));
		}
		return message.SyntaxError();
	}
};
