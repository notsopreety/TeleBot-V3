const axios = require("axios");
const { inlineKeyboard, randomString } = require("../../utils.js");

// Keyless weather data from Open-Meteo (geocoding + forecast + air quality).
const COND_GROUPS = [
	{ codes: [0, 1], key: "condClear", theme: ["#1D6FE0", "#6EC1FF"], icon: "sun", emojiDay: "☀️", emojiNight: "🌙" },
	{ codes: [2, 3], key: "condCloudy", theme: ["#5B6B82", "#9FB3C8"], icon: "cloudy", emojiDay: "☁️", emojiNight: "☁️" },
	{ codes: [45, 48], key: "condFog", theme: ["#6B7A8D", "#A8B6C2"], icon: "fog", emojiDay: "🌫️", emojiNight: "🌫️" },
	{ codes: [51, 53, 55, 56, 57], key: "condDrizzle", theme: ["#3E7CB1", "#7FB2D9"], icon: "rain", emojiDay: "🌦️", emojiNight: "🌦️" },
	{ codes: [61, 63, 65, 66, 67, 80, 81, 82], key: "condRain", theme: ["#2F4B7C", "#5B84B8"], icon: "rain", emojiDay: "🌧️", emojiNight: "🌧️" },
	{ codes: [71, 73, 75, 77, 85, 86], key: "condSnow", theme: ["#7FA8C9", "#C9DCEC"], icon: "snow", emojiDay: "❄️", emojiNight: "❄️" },
	{ codes: [95, 96, 99], key: "condThunder", theme: ["#2B2D5C", "#5A5E9E"], icon: "thunder", emojiDay: "⛈️", emojiNight: "⛈️" }
];

function conditionFor(code) {
	return COND_GROUPS.find(group => group.codes.includes(Number(code))) || COND_GROUPS[1];
}

function shade(hex, percent) {
	const n = parseInt(String(hex).slice(1), 16);
	const t = percent < 0 ? 0 : 255;
	const p = Math.abs(percent) / 100;
	const r = Math.round((t - (n >> 16)) * p) + (n >> 16);
	const g = Math.round((t - ((n >> 8) & 0xff)) * p) + ((n >> 8) & 0xff);
	const b = Math.round((t - (n & 0xff)) * p) + (n & 0xff);
	return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function themeFor(group, isDay) {
	const [top, bottom] = group.theme;
	return isDay ? [top, bottom] : [shade(top, -35), shade(bottom, -35)];
}

function cloudSvg(fill = "#FFFFFF") {
	return `<g fill="${fill}"><ellipse cx="36" cy="60" rx="24" ry="17"/><ellipse cx="58" cy="48" rx="22" ry="19"/><rect x="22" y="54" width="62" height="19" rx="9"/></g>`;
}

function iconSvg(kind) {
	switch (kind) {
		case "sun": {
			const rays = Array.from({ length: 8 }, (_, i) => `<line x1="50" y1="6" x2="50" y2="20" transform="rotate(${i * 45} 50 50)"/>`).join("");
			return `<g stroke="#FFD93B" stroke-width="7" stroke-linecap="round">${rays}</g><circle cx="50" cy="50" r="25" fill="#FFD93B"/>`;
		}
		case "moon":
			return `<path d="M64 14 A36 36 0 1 0 86 74 A28 28 0 1 1 64 14Z" fill="#F4F1DE"/>`;
		case "cloudy":
			return `<g opacity="0.75" transform="translate(14 16) scale(0.72)">${cloudSvg("#D7E3EF")}</g>${cloudSvg()}`;
		case "fog":
			return `${cloudSvg()}<g stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.9"><line x1="28" y1="82" x2="74" y2="82"/><line x1="34" y1="90" x2="68" y2="90"/></g>`;
		case "rain":
			return `${cloudSvg()}<g stroke="#BFE3FF" stroke-width="5" stroke-linecap="round"><line x1="34" y1="76" x2="28" y2="90"/><line x1="50" y1="78" x2="44" y2="92"/><line x1="66" y1="76" x2="60" y2="90"/></g>`;
		case "snow": {
			const flake = (cx, cy) => [0, 60, 120].map(a => `<line x1="${cx}" y1="${cy - 7}" x2="${cx}" y2="${cy + 7}" transform="rotate(${a} ${cx} ${cy})"/>`).join("");
			return `${cloudSvg()}<g stroke="#EAF6FF" stroke-width="4" stroke-linecap="round">${flake(34, 83)}${flake(52, 89)}${flake(68, 83)}</g>`;
		}
		case "thunder":
			return `${cloudSvg()}<polygon points="55,64 42,84 52,84 45,99 67,77 56,77 64,64" fill="#FFD93B"/>`;
		default:
			return cloudSvg();
	}
}

function iconAt(kind, cx, cy, size) {
	const scale = size / 100;
	return `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${scale})">${iconSvg(kind)}</g>`;
}

function compass(degrees) {
	const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
	return dirs[Math.round(Number(degrees || 0) / 45) % 8];
}

function weekdayName(dateText, langCode) {
	const locales = { en: "en-US", ne: "ne-NP", ko: "ko-KR" };
	try {
		return new Intl.DateTimeFormat(locales[langCode] || "en-US", { weekday: "short", timeZone: "UTC" })
			.format(new Date(dateText + "T00:00:00Z"));
	}
	catch {
		return dateText;
	}
}

function timeOfDay(iso) {
	return String(iso || "").slice(11, 16) || "--:--";
}

function aqiInfo(usAqi) {
	const value = Number(usAqi);
	if (isNaN(value)) return null;
	if (value <= 50) return { key: "aqiGood", color: "#35C48D" };
	if (value <= 100) return { key: "aqiModerate", color: "#E3C341" };
	if (value <= 150) return { key: "aqiUsG", color: "#E8913A" };
	if (value <= 200) return { key: "aqiUnhealthy", color: "#E5534B" };
	if (value <= 300) return { key: "aqiVeryUnhealthy", color: "#A371F7" };
	return { key: "aqiHazardous", color: "#C44D8F" };
}

async function fetchWeather(city) {
	const geoResponse = await axios.get("https://geocoding-api.open-meteo.com/v1/search", {
		params: { name: city, count: 1, format: "json", language: "en" },
		timeout: 15000
	});
	const place = geoResponse.data?.results?.[0];
	if (!place) return null;

	const [weatherResult, airResult] = await Promise.allSettled([
		axios.get("https://api.open-meteo.com/v1/forecast", {
			params: {
				latitude: place.latitude,
				longitude: place.longitude,
				timezone: "auto",
				forecast_days: 7,
				current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m",
				daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max"
			},
			timeout: 20000
		}),
		axios.get("https://air-quality-api.open-meteo.com/v1/air-quality", {
			params: { latitude: place.latitude, longitude: place.longitude, current: "pm2_5,us_aqi" },
			timeout: 15000
		})
	]);
	if (weatherResult.status !== "fulfilled") throw weatherResult.reason;
	const weather = weatherResult.value.data;
	return {
		place,
		timezone: weather.timezone || place.timezone,
		current: weather.current,
		daily: weather.daily,
		air: airResult.status === "fulfilled" ? airResult.value.data?.current : null
	};
}

function forecastDays(data) {
	const daily = data.daily || {};
	return (daily.time || []).slice(1, 6).map((date, index) => {
		const i = index + 1;
		return {
			date,
			code: daily.weather_code?.[i],
			max: daily.temperature_2m_max?.[i],
			min: daily.temperature_2m_min?.[i],
			rain: daily.precipitation_probability_max?.[i]
		};
	});
}

async function renderCard(data, getLang, langCode) {
	const sharp = require("sharp");
	const current = data.current;
	const group = conditionFor(current.weather_code);
	const isDay = current.is_day === 1;
	const [top, bottom] = themeFor(group, isDay);
	const iconKind = !isDay && group.icon === "sun" ? "moon" : group.icon;
	const aqi = aqiInfo(data.air?.us_aqi);
	const sunrise = timeOfDay(data.daily?.sunrise?.[0]);
	const sunset = timeOfDay(data.daily?.sunset?.[0]);
	const dateLine = `${weekdayName(String(current.time || "").slice(0, 10), langCode)} ${timeOfDay(current.time)}`;
	const width = 1200;
	const height = 860;
	const chips = [
		[getLang("lblHumidity"), `${Math.round(current.relative_humidity_2m ?? 0)}%`],
		[getLang("lblWind"), `${Math.round(current.wind_speed_10m ?? 0)} km/h ${compass(current.wind_direction_10m)}`],
		[getLang("lblPressure"), `${Math.round(current.pressure_msl ?? 0)} hPa`],
		[getLang("lblSunrise"), sunrise],
		[getLang("lblSunset"), sunset],
		[getLang("lblAir"), aqi ? `${getLang(aqi.key)} (${Math.round(data.air.us_aqi)})` : "—"]
	];
	const chipWidth = 352;
	const chipHeight = 92;
	let chipsSvg = "";
	chips.forEach(([label, value], i) => {
		const col = i % 3;
		const row = Math.floor(i / 3);
		const x = 48 + col * (chipWidth + 24);
		const y = 410 + row * (chipHeight + 18);
		chipsSvg += `<rect x="${x}" y="${y}" width="${chipWidth}" height="${chipHeight}" rx="14" fill="#FFFFFF" fill-opacity="0.12"/>`
			+ `<text x="${x + 20}" y="${y + 34}" font-family="sans-serif" font-size="19" fill="#FFFFFF" opacity="0.85">${escapeText(label)}</text>`
			+ `<text x="${x + 20}" y="${y + 68}" font-family="sans-serif" font-size="27" font-weight="700" fill="#FFFFFF">${escapeText(value)}</text>`;
	});

	const days = forecastDays(data);
	const colWidth = 1104 / 5;
	let forecastSvg = `<rect x="48" y="672" width="1104" height="150" rx="16" fill="#000000" fill-opacity="0.18"/>`;
	days.forEach((day, i) => {
		const cx = 48 + colWidth * i + colWidth / 2;
		const dayGroup = conditionFor(day.code);
		forecastSvg += `<text x="${cx}" y="706" text-anchor="middle" font-family="sans-serif" font-size="21" font-weight="700" fill="#FFFFFF">${escapeText(weekdayName(day.date, langCode))}</text>`
			+ iconAt(dayGroup.icon, cx, 742, 48)
			+ `<text x="${cx}" y="788" text-anchor="middle" font-family="sans-serif" font-size="21" font-weight="700" fill="#FFFFFF">${Math.round(day.max ?? 0)}° / ${Math.round(day.min ?? 0)}°</text>`
			+ (day.rain != null ? `<text x="${cx}" y="812" text-anchor="middle" font-family="sans-serif" font-size="17" fill="#DCEBFF">💧${Math.round(day.rain)}%</text>` : "");
	});

	const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}"/>
      <stop offset="1" stop-color="${bottom}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="36" fill="url(#sky)"/>
  <circle cx="1120" cy="60" r="210" fill="#FFFFFF" opacity="0.08"/>
  <circle cx="60" cy="810" r="170" fill="#FFFFFF" opacity="0.06"/>
  <text x="48" y="70" font-family="sans-serif" font-size="42" font-weight="700" fill="#FFFFFF">${escapeText(data.place.name)}, ${escapeText(data.place.country || "")}</text>
  <text x="48" y="106" font-family="sans-serif" font-size="23" fill="#FFFFFF" opacity="0.85">${escapeText(dateLine)} · ${escapeText(data.timezone || "")}</text>
  ${iconAt(iconKind, 1015, 185, 230)}
  <text x="48" y="265" font-family="sans-serif" font-size="132" font-weight="700" fill="#FFFFFF">${Math.round(current.temperature_2m ?? 0)}°</text>
  <text x="52" y="322" font-family="sans-serif" font-size="36" font-weight="600" fill="#FFFFFF">${escapeText(getLang(group.key))}</text>
  <text x="52" y="362" font-family="sans-serif" font-size="25" fill="#FFFFFF" opacity="0.9">${escapeText(getLang("lblFeels"))}: ${Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0)}°</text>
  ${chipsSvg}
  ${forecastSvg}
  <text x="48" y="654" font-family="sans-serif" font-size="23" font-weight="700" fill="#FFFFFF">${escapeText(getLang("forecastTitle"))}</text>
</svg>`;
	return sharp(Buffer.from(svg)).png().toBuffer();
}

function escapeText(text) {
	return String(text ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function textReport(data, getLang, langCode) {
	const current = data.current;
	const group = conditionFor(current.weather_code);
	const emoji = current.is_day === 1 ? group.emojiDay : group.emojiNight;
	const aqi = aqiInfo(data.air?.us_aqi);
	const lines = [
		`📍 *${escapeText(data.place.name)}, ${escapeText(data.place.country || "")}* — ${weekdayName(String(current.time || "").slice(0, 10), langCode)} ${timeOfDay(current.time)}`,
		`${emoji} *${Math.round(current.temperature_2m ?? 0)}°C* · ${escapeText(getLang(group.key))}`,
		`${escapeText(getLang("lblFeels"))}: ${Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0)}°C`,
		`💧 ${escapeText(getLang("lblHumidity"))}: ${Math.round(current.relative_humidity_2m ?? 0)}%`,
		`💨 ${escapeText(getLang("lblWind"))}: ${Math.round(current.wind_speed_10m ?? 0)} km/h ${compass(current.wind_direction_10m)}`,
		`${escapeText(getLang("lblPressure"))}: ${Math.round(current.pressure_msl ?? 0)} hPa`,
		`🌅 ${escapeText(getLang("lblSunrise"))} ${timeOfDay(data.daily?.sunrise?.[0])} · 🌇 ${escapeText(getLang("lblSunset"))} ${timeOfDay(data.daily?.sunset?.[0])}`
	];
	if (aqi) lines.push(`🍃 ${escapeText(getLang("lblAir"))}: ${escapeText(getLang(aqi.key))} (PM2.5 ${Math.round(data.air.pm2_5 ?? 0)} µg/m³)`);
	lines.push("", `*${escapeText(getLang("forecastTitle"))}*`);
	for (const day of forecastDays(data)) {
		const dayGroup = conditionFor(day.code);
		let line = getLang("forecastDayLine", weekdayName(day.date, langCode), Math.round(day.max ?? 0), Math.round(day.min ?? 0), getLang(dayGroup.key));
		if (day.rain != null) line += ` ${getLang("rainChance", Math.round(day.rain))}`;
		lines.push(line);
	}
	return lines.join("\n");
}

const QUICK_CITIES = [
	{ key: "cityKathmandu", city: "Kathmandu" },
	{ key: "citySeoul", city: "Seoul" },
	{ key: "cityLondon", city: "London" },
	{ key: "cityNewYork", city: "New York" },
	{ key: "cityTokyo", city: "Tokyo" }
];

async function sendWeather({ message, city, getLang, langCode }) {
	let data;
	try {
		data = await fetchWeather(city);
	}
	catch {
		return message.reply(getLang("failed"));
	}
	if (!data) return message.reply(getLang("failed"));

	try {
		const buffer = await renderCard(data, getLang, langCode || "en");
		return message.reply({ attachment: [{ type: "photo", buffer, filename: "weather.png" }] });
	}
	catch {
		return message.reply(textReport(data, getLang, langCode || "en"));
	}
}

module.exports = {
	config: {
		name: "weather",
		aliases: ["forecast", "wthr", "weatherforecast"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "utility"
	},

	onStart: async function ({ args, message, event, getLang, langCode, commandName }) {
		const city = args.join(" ").trim();
		if (!city) {
			const token = randomString(8);
			const rows = [];
			QUICK_CITIES.forEach((item, index) => {
				const button = { text: getLang(item.key), callback_data: `weather:${token}:${index}` };
				if (index % 2 == 0) rows.push([button]);
				else rows[rows.length - 1].push(button);
			});
			const sent = await message.reply(getLang("missing"), { reply_markup: inlineKeyboard(rows) });
			const messageID = sent?.message_id ?? sent?.messageID;
			if (messageID) {
				QUICK_CITIES.forEach((item, index) => {
					global.TeleBot.onCallback.set(`weather:${token}:${index}`, {
						commandName,
						author: event.senderID,
						token,
						city: item.city,
						messageID
					});
				});
			}
			return sent;
		}
		return sendWeather({ message, city, getLang, langCode });
	},

	onCallback: async function ({ Callback, message, getLang, langCode }) {
		if (!Callback.city) return;
		return sendWeather({ message, city: Callback.city, getLang, langCode });
	}
};
