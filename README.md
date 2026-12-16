# TeleBot-V3

A fully modular Telegram bot framework inspired by **Goat-Bot-V2** (Facebook Messenger),
ported to Telegram and built on [`node-telegram-bot-api`](https://github.com/yagop/node-telegram-bot-api) (v2).

It keeps Goat's developer contract — drop a file in `scripts/cmds` or `scripts/events`, get
`onStart / onChat / onFirstChat / onReply / onReaction / onEvent / onAnyEvent / onCallback`,
per-chat settings, roles, cooldowns, aliases, languages, and a JSON/SQLite data layer —
and maps Messenger concepts onto Telegram: `thread = chat`, `user = Telegram user`,
`admin box = chat admin`, `onReply = reply-to-message`, `onReaction = message reactions`,
`onEvent = join/leave/member/title/photo service events`.

## Quick start

```bash
npm install
```

1. Talk to [@BotFather](https://t.me/BotFather), create a bot, copy the token.
2. Edit `config.json`:
   - `telegramBotToken`: your token (or set `TELEGRAM_BOT_TOKEN`).
   - `adminBot`: your numeric Telegram user ID(s) as strings.
   - `dashBoard.password`: change the dashboard password.
3. Start:

```bash
npm start          # production (restarts automatically on /restart)
npm run dev        # development (uses config.dev.json when present)
npm run selfcheck  # offline core test with a mocked Telegram API
```

Add the bot to a group, make it an administrator (needed for kicks, bans, reactions, and
member events), then send `/help`.

## Configuration

`config.json` mirrors Goat's config, adapted to Telegram:

| Key | Meaning |
| --- | --- |
| `telegramBotToken` | Bot token from BotFather |
| `prefix` | Global command prefix (default `/`) |
| `adminBot` | Bot administrator user IDs (role 2) |
| `adminOnly` | Bot-admin-only mode + ignored commands |
| `whiteListMode`, `whiteListModeThread` | Restrict bot to listed users/chats |
| `database.type` | `json` or `sqlite` (built-in `node:sqlite`, Node ≥ 22.5; falls back to JSON) |
| `hideNotiMessage`, `logEvents` | Silence notices / logging |
| `dashBoard`, `serverUptime` | Web dashboard + `/uptime` on the same port |
| `autoRestart`, `autoUptime`, `autoLoadScripts` | Restart, uptime pings, hot-reload scripts |
| `optionsTelegram` | Allowed update types, polling, `setMyCommands` |
| `externalApis` | OpenWeather, OpenAI-compatible AI/image, NASA keys |

`configCommands.json` holds `commandBanned`, `envGlobal`, `envCommands`, and `envEvents`
(per-command config, like Goat). Both files hot-reload when edited. Use
`NODE_ENV=development` with `config.dev.json` / `configCommands.dev.json` for a dev profile.

The dashboard (`http://localhost:3001`, password from `dashBoard.password`) shows stats and
lets admins ban/unban users and chats and enable/disable commands. `GET /uptime` returns
`{ status: "ok" }` for uptime monitors.

## Writing commands

Create `scripts/cmds/<name>.js`:

```js
module.exports = {
	config: {
		name: "hello",
		aliases: ["hi"],
		version: "1.0",
		author: "you",
		countDown: 3,
		role: 0, // 0 everyone, 1 group admin, 2 bot admin
		description: { en: "Say hello" },
		category: "info",
		guide: { en: "{pn}" }
	},
	langs: {
		en: { hello: "Hello %1!" }
	},

	onStart: async function ({ args, message, event, getLang, usersData }) {
		return message.reply(getLang("hello", event.userInfo.name));
	}
};
```

Hooks:

- `onStart({ args, commandName, getLang, removeCommandNameFromBody, ... })` — a prefixed command.
- `onChat(...)` — every message. Return a function to run it after ban/role checks (Goat style).
- `onFirstChat(...)` — first message in a chat since startup.
- `onReply({ Reply })` — reply to a stored bot message. Store with
  `const sent = await message.reply(...); TeleBot.onReply.set(sent.message_id, { commandName, ... })`.
- `onReaction({ Reaction })` — reaction on a stored bot message (`TeleBot.onReaction`).
- `onCallback({ Callback })` — inline button. Either store
  `TeleBot.onCallback.set(data, { commandName })`, or use callback data `<commandName>:<payload>`.
- `onEvent(...)` / `onAnyEvent(...)` — service events / every update.
- `onLoad(...)` — runs once when the file loads.

Event scripts in `scripts/events` export `config` + `onStart` returning a handler
(see `welcome.js`). `message.reply` / `message.send` accept a string or
`{ body, attachment, mentions, parse_mode, reply_markup }`; attachments can be URLs,
`file_id`s, Buffers, or `{ type, url }`. `api` mirrors Goat's FB API
(`sendMessage`, `getUserInfo`, `getThreadInfo`, `removeUserFromGroup`, `getCurrentUserID`, …)
plus `api.raw` for the full Telegram API.

Data API (same shape as Goat):

```js
await usersData.get(userID);                      // { exp, money, banned, data, ... }
await usersData.set(userID, value, "data.color"); // nested path
await threadsData.get(threadID, "data.rules", []);
await globalData.get(key, path, defaultValue);
```

## Feature parity with Goat-Bot-V2

Ported (72 commands + 5 events):

- **Core:** prefix commands (+ per-chat prefix), aliases (global + per-chat), roles
  (0/1/2 with per-chat `setrole`), cooldowns, command bans, admin-only and
  group-admin-only modes with ignore lists, whitelists, user/chat bans, global bans
  (`gban` in `config.json` + `database/data/gban.json`, managed from the dashboard),
  analytics, `onReply`/`onReaction`/`onCallback`, auto-reload scripts, auto-restart
  (the "Restarting…" reply is edited to "Bot restarted" on startup), offline-backlog
  skipping with a persisted polling offset, uptime server, dashboard (stats + top
  commands, user/chat management, welcome/leave/rank-up editors, command search and
  toggles, gban manager, config view), JSON/SQLite storage, en/ne/ko language packs
  (all command/event texts centralized in `languages/cmds/<lang>.js` and
  `languages/events/<lang>.js`, Goat-style; system strings in `languages/<lang>.lang`).
  Language resolution: per-user preference (`/setlang <lang>`, anyone) > group
  language (`/setlang <lang> -g`, group admins; `/setlang auto -g` follows users) >
  global config.
Commands are grouped into 11 categories (labels translated in en/ne/ko):
`admin`, `config`, `owner`, `info`, `media`, `game`, `economy`, `rank`, `ai`,
`image`, `utility`.

- **Info:** `help` (paginated, with inline buttons), `start`, `tid`, `uid`, `patro`
  (daily Nepali calendar from the hosted API), `apiinfo` (backend health + routes).
- **Admin:** `ban`, `kick`, `warn`, `onlyadminbox`, `admin`, `adminonly`,
  `ignoreonlyad`, `ignoreonlyadbox`, `badwords`, `busy`, `all`, `callad`,
  `filteruser`, `unsend`, `antichangeinfobox`, `adduser` (invite link), `count`,
  `refresh`, `rules`, `sendnoti`.
- **Config:** `setalias`, `setwelcome`, `setleave`, `setlang`, `shortcut`, `prefix`,
  `setrole`, `setrankup`, `sorthelp` (per-chat name/category help layout).
- **Game/Economy/Rank:** `balance`, `daily`, `rank` (SVG photo card + EXP on chat),
  `rankup`, `customrankcard`, `guessnumber`, `quiz` (local question bank, A–D
  buttons, coin reward).
- **AI:** `duckai` (SamirAPI AI chat, alias `gpt`, model picker buttons).
- **Image:** `avatar`, `emojimix`, `moon` (lunaf scrape + photo).
- **Media:** `ss` (webpage screenshot via thum.io), `igdl`, `fbdl`, `tikdl`, `pindl`
  (rich caption with title/quality/dimensions/duration + per-quality buttons and
  source link), `spotifydl`, `scdl`, `teradl` — each follows the progress-message
  pattern (⏳ placeholder edited/deleted on completion).
- **Utility:** `translate`, `weather`, `appstore`, `emojimean` (emojiall scrape),
  `wiki` (localized Wikipedia with article picker buttons).
- **Owner:** `eval`, `shell` (alias `cmd`), `restart`, `loadconfig`, `backupdata`
  (export + reply-to-file restore), `jsontosqlite` (SQLite snapshot download),
  `jsontomongodb` (Mongo-importable JSON dump), `event` (load/unload/install event
  scripts from chat), `notification` (broadcast), `thread`, `user`, `update`
  (git pull), `setavt`.
  AI/weather need keys in `config.json` → `externalApis`.
  Dead-API commands (`dhbc`, `hubble`) were removed.
- **Events:** `welcome`, `leave`, `checkwarn`, `autoUpdateThreadInfo`, `logsbot`.

Not applicable on Telegram (no platform equivalent):

- `getfbstate` (Facebook cookies) and `setname`/`autosetname` (per-member nicknames —
  Telegram bots have one global name), plus full member enumeration for
  `all`/`filteruser` (Telegram bots only see known members + admins, so members are
  remembered as they speak).

## Project layout

```
index.js            restart wrapper (exit code 2 = restart)
TeleBot.js          bootstrap: config, globals, DB, scripts, polling, dashboard
bot/handler/        update normalization + dispatch (Goat's handlerEvents)
bot/login/          bot login, script/data loaders
database/           JSON/SQLite store + users/threads/global controllers
dashboard/          Express dashboard + /uptime
scripts/cmds/       commands (one file per command)
scripts/events/     event scripts (welcome, leave, ...)
languages/<lang>.lang        system strings (handler messages)
languages/cmds/<lang>.js     all command texts (description/guide/text per command)
languages/events/<lang>.js   all event texts
config.json, configCommands.json
test/selfcheck.js   offline verification (mocked Telegram API)
```

## Console logging

Like Goat-Bot-V2, the console narrator reports everything:

- One `UPDATE` line per incoming update — type, chat, user, text preview, attachments,
  reply target, mentions, reaction emoji, callback data, or join/leave/title/photo event.
- `CALL COMMAND` for prefixed commands, plus `ONCHAT` / `ONREPLY` / `ONREACTION` /
  `ONEVENT` / `ONANYEVENT` / `ONFIRSTCHAT` / `EVENT COMMAND` hook executions.
- Warnings for blocked and denied calls (`BLOCKED`, `PERMISSION`, `COOLDOWN`, `COMMAND`),
  `DATABASE` new user/chat lines, per-command `✔` load lines, config reloads, polling
  errors with stacks, and dashboard/shutdown lines.

Control verbosity with `logEvents` in `config.json` (`disableAll`, `message`,
`message_reaction`, `callback_query`, `event`, `edited_message`). Set
`logEvents.detailedChatLog: true` to log every incoming update as raw JSON
instead of the compact one-line summary.

## Telegram API features wired in

Everything in `node-telegram-bot-api` v2 is reachable:

- **Every Bot API method** via `api.raw.*` (also `global.TeleBot.bot.api`), plus Goat-style
  helpers in `bot/apiAdapter.js` (`sendMessage`, `getUserInfo`, `removeUserFromGroup`, …).
- **Keyboards:** inline + reply keyboards via `InlineKeyboardBuilder` /
  `ReplyKeyboardBuilder` (re-exported from `global.utils`, also `utils.inlineKeyboard()` /
  `utils.replyKeyboard()`), `callback_query` routing via `TeleBot.onCallback` or
  `<command>:<payload>` data (see `help.js` pagination and `/start` buttons).
- **Uploads/media:** `InputFile` (bytes/streams), `fromPath` (disk files), media groups,
  photos/videos/audio/documents/animations/stickers — all through `message.reply({ attachment })`.
- **Rich text:** `EntityBuilder` for precise entities; mentions via `text_mention`.
  Text replies default to Markdown (`optionsTelegram.parseMode` in `config.json`;
  helpers `utils.mdBold/mdItalic/mdCode/mdLink/escapeMarkdown`). If Telegram rejects
  markup, the sender automatically retries as plain text — pass `parse_mode: false`
  per-message to opt out, or `parse_mode: "HTML"` / `"MarkdownV2"` to override.
- **Updates:** long polling with `allowedUpdates`, timeout/limit/retry, transport options
  (`optionsTelegram.transport`: `apiRoot`, timeouts, retries, opt-in rate limiting);
  webhook mode by mounting `webhookCallback` (already wired in `dashboard/server.js` when
  `optionsTelegram.webhook.enable` is set).
- **Lifecycle:** `bot.use` middleware error boundary, `bot.init()` identity, `setMyCommands`
  publishing on startup.

## Notes

- Make the bot a group **admin** for kicks/bans, reactions, and member/title events.
  Use `allowedUpdates` in `optionsTelegram` to control which updates arrive.
- `eval` and `shell` run arbitrary code on the server — bot-admin only, like Goat.
- Data lives in `database/data/` (JSON files or `telebot.sqlite`); `backupdata` exports it.
- Run **one** instance per token — two pollers cause Telegram `409 Conflict` errors.
- Updates are dispatched **concurrently**: a slow command (download, AI call) never
  blocks later messages. Trade-off: an update is confirmed to Telegram before its
  handler finishes, so a hard crash mid-command loses that one command execution
  (the polling offset still persists every 5 seconds).
- Reply/button/reaction flows are owner-checked centrally: only the user who
  started them — or joined game participants — can proceed. Others get a private
  popup (button alert or DM) and their reply is deleted. Multi-player games
  (`guessnumber multi`) accept participants via a 🎮 Join button.
