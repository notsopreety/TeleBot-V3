const { inlineKeyboard, randomString } = require("../../utils.js");

function formatUptime(totalSeconds) {
	let seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
	const days = Math.floor(seconds / 86400);
	seconds %= 86400;
	const hours = Math.floor(seconds / 3600);
	seconds %= 3600;
	const minutes = Math.floor(seconds / 60);
	seconds %= 60;
	const parts = [];
	if (days) parts.push(`${days}d`);
	if (hours) parts.push(`${hours}h`);
	if (minutes) parts.push(`${minutes}m`);
	if (seconds || !parts.length) parts.push(`${seconds}s`);
	return parts.join(" ");
}

function mb(value) {
	const num = Number(value);
	return Number.isFinite(num) ? num.toFixed(2) : "-";
}

async function getJson(url, headers) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 10000);
	try {
		const res = await fetch(url, { headers, signal: controller.signal });
		const payload = await res.json().catch(() => null);
		if (!res.ok || !payload || payload.success === false)
			throw new Error(payload?.error?.message || payload?.message || `HTTP ${res.status}`);
		return payload.data ?? payload;
	}
	finally {
		clearTimeout(timer);
	}
}

function refreshKeyboard(token, getLang) {
	return inlineKeyboard([[{ text: getLang("btnRefresh"), callback_data: `apiinfo:${token}:refresh` }]]);
}

async function buildReport(getLang) {
	const base = String(global.TeleBot.config?.externalApis?.samirAiApiUrl || "https://api.samirbadaila.com.np/api").replace(/\/$/, "");
	const key = global.TeleBot.config?.externalApis?.samirAiApiKey || "";
	const headers = { Accept: "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}) };

	const [healthResult, routesResult] = await Promise.allSettled([
		getJson(`${base}/health`, headers),
		getJson(base, headers)
	]);

	const lines = [getLang("title"), base];

	if (healthResult.status === "fulfilled" && healthResult.value && typeof healthResult.value === "object") {
		const health = healthResult.value;
		lines.push(getLang("status", health.status || getLang("unknown")));
		if (Number.isFinite(Number(health.uptimeSeconds)))
			lines.push(getLang("uptime", formatUptime(health.uptimeSeconds)));
		if (health.environment)
			lines.push(getLang("environment", health.environment));
		if (health.nodeVersion)
			lines.push(getLang("nodeVersion", health.nodeVersion));
		const memory = health.memoryUsageMB;
		if (memory && typeof memory === "object" && ["rss", "heapUsed", "heapTotal"].some(field => Number.isFinite(Number(memory[field]))))
			lines.push(getLang("memory", mb(memory.rss), mb(memory.heapUsed), mb(memory.heapTotal)));
		if (health.cache && typeof health.cache === "object" && Number.isFinite(Number(health.cache.keysCount)))
			lines.push(getLang("cache", health.cache.keysCount, health.cache.hitRate ?? "-"));
	}
	else {
		lines.push(getLang("healthFailed", healthResult.reason?.message || String(healthResult.reason || getLang("unknown"))));
	}

	if (routesResult.status === "fulfilled" && routesResult.value && typeof routesResult.value === "object") {
		const routesData = routesResult.value;
		const routes = Array.isArray(routesData.routes) ? routesData.routes : [];
		const total = Number.isFinite(Number(routesData.totalRoutes)) ? Number(routesData.totalRoutes) : routes.length;
		if (routesData.version)
			lines.push(getLang("version", routesData.version));
		lines.push("", getLang("routesTitle", total));
		for (const route of routes)
			lines.push(`• ${route?.name || route?.mountPath || "?"}${route?.name && route?.mountPath ? ` — ${route.mountPath}` : ""}`);
	}
	else {
		lines.push("", getLang("routesUnavailable", routesResult.reason?.message || String(routesResult.reason || getLang("unknown"))));
	}

	return lines.join("\n");
}

module.exports = {
	config: {
		name: "apiinfo",
		aliases: ["api"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 10,
		role: 0,
		category: "info"
	},

	onStart: async function ({ message, event, api, getLang, commandName }) {
		const progress = await message.reply(getLang("loading"));
		const progressId = progress?.message_id ?? progress?.messageID;
		const token = randomString(8);
		if (progressId != null) {
			global.TeleBot.onCallback.set(`apiinfo:${token}:refresh`, {
				commandName,
				author: event.senderID,
				token,
				messageID: progressId
			});
		}

		const text = await buildReport(getLang);
		try {
			if (progressId != null)
				return await api.editMessageText(event.threadID, progressId, text, { reply_markup: refreshKeyboard(token, getLang) });
		}
		catch { }
		return message.reply(text, { reply_markup: refreshKeyboard(token, getLang) });
	},

	onCallback: async function ({ Callback, event, api, getLang }) {
		const text = await buildReport(getLang);
		await api.editMessageText(event.threadID, Callback.messageID ?? event.messageID, text, {
			reply_markup: refreshKeyboard(Callback.token, getLang)
		}).catch(() => { });
	}
};
