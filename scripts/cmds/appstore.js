const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

const MAX_CAPTION = 1024;

function formatCount(n) {
	const num = Number(n || 0);
	if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
	if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
	return String(Math.floor(num));
}

function formatSize(bytes) {
	const num = Number(bytes || 0);
	if (!num) return "";
	return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function appImage(app) {
	return app?.screenshotUrls?.[0] || app?.artworkUrl512 || app?.artworkUrl100 || "";
}

function appCaption(app, getLang) {
	const lines = [`📱 ${app.trackName || "?"}`];
	if (app.artistName) lines.push(`👨‍💻 ${getLang("developer", app.artistName)}`);
	const rating = Number(app.averageUserRating || 0);
	if (rating > 0) lines.push(`⭐ ${getLang("rating", rating.toFixed(1), formatCount(app.userRatingCount))}`);
	const price = Number(app.price || 0) === 0 ? getLang("free") : (app.formattedPrice || `$${app.price}`);
	lines.push(`💸 ${getLang("price", price)}`);
	const size = formatSize(app.fileSizeBytes);
	if (size) lines.push(`📦 ${getLang("size", size)}`);
	if (app.primaryGenreName) lines.push(`🏷 ${getLang("genre", app.primaryGenreName)}`);
	if (app.version) lines.push(`🔖 ${getLang("version", app.version)}`);
	if (app.currentVersionReleaseDate) lines.push(`🕒 ${getLang("updated", String(app.currentVersionReleaseDate).slice(0, 10))}`);
	if (app.minimumOsVersion) lines.push(`📱 ${getLang("minOs", app.minimumOsVersion)}`);
	if (app.contentAdvisoryRating) lines.push(`🔞 ${app.contentAdvisoryRating}`);
	if (app.trackViewUrl) lines.push(`🔗 ${app.trackViewUrl}`);

	let caption = lines.join("\n");
	const description = String(app.description || "").trim().replace(/\s+/g, " ");
	if (description) {
		const room = MAX_CAPTION - caption.length - 3;
		if (room > 40) caption += `\n\n📖 ${description.slice(0, Math.min(room, 420))}${description.length > 420 ? "…" : ""}`;
	}
	return caption.slice(0, MAX_CAPTION);
}

function linkRows(app, getLang) {
	const rows = [];
	const links = [];
	if (app.trackViewUrl) links.push({ text: getLang("btnAppStore"), url: app.trackViewUrl });
	links.push({ text: getLang("btnGooglePlay"), url: `https://play.google.com/store/search?q=${encodeURIComponent(app.trackName || "")}&c=apps` });
	const developerUrl = app.sellerUrl || app.artistViewUrl;
	if (developerUrl) links.push({ text: getLang("btnDeveloper"), url: developerUrl });
	if (links.length) rows.push(links);
	return rows;
}

function resultRows(results, token) {
	return results.map((app, index) => [{
		text: String(app.trackName || "?").slice(0, 60),
		callback_data: `appstore:${token}:${index}`
	}]);
}

function detailKeyboard(app, results, token, getLang) {
	return inlineKeyboard([...resultRows(results, token), ...linkRows(app, getLang)]);
}

async function sendDetail({ message, app, results, token, getLang, replyTo }) {
	const caption = appCaption(app, getLang);
	const keyboard = detailKeyboard(app, results, token, getLang);
	const image = appImage(app);
	if (image) {
		try {
			return await message.send({
				body: caption,
				attachment: [{ type: "photo", url: image }],
				reply_markup: keyboard,
				...(replyTo ? { reply_to_message_id: replyTo } : {})
			});
		}
		catch { }
	}
	return message.reply(caption, { reply_markup: keyboard });
}

module.exports = {
	config: {
		name: "appstore",
		aliases: ["appsearch", "apps", "itunes"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "utility",
		envConfig: {
			limitResult: 5
		}
	},

	onStart: async function ({ args, message, event, getLang, envCommands, commandName }) {
		const query = args.join(" ").trim();
		if (!query) return message.reply(getLang("missing"));
		const limit = Number(envCommands[commandName]?.limitResult || 5);
		try {
			const { data } = await axios.get("https://itunes.apple.com/search", {
				params: { term: query, entity: "software", limit },
				timeout: 15000
			});
			const results = data.results || [];
			if (!results.length) return message.reply(getLang("notFound", query));

			const token = randomString(8);
			const sent = await sendDetail({ message, app: results[0], results, token, getLang });
			const messageID = sent?.message_id ?? sent?.messageID;
			if (messageID) {
				results.forEach((app, index) => {
					global.TeleBot.onCallback.set(`appstore:${token}:${index}`, {
						commandName,
						author: event.senderID,
						token,
						index,
						results,
						messageID
					});
				});
			}
			return sent;
		}
		catch {
			return message.reply(getLang("notFound", query));
		}
	},

	onCallback: async function ({ Callback, event, message, getLang }) {
		const app = Callback.results?.[Callback.index];
		if (!app) return;
		return sendDetail({
			message,
			app,
			results: Callback.results,
			token: Callback.token,
			getLang,
			replyTo: event.messageID
		});
	}
};
