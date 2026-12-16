// Central command language config (Goat-Bot-V2 style).
// All command texts live here; per-command `langs` in command files
// (if any) take priority. Restart the bot after editing.
module.exports = {
	"adduser": {
		"description": "Invite a user to this chat",
		"guide": "{pn} [@tag | <user id> | @username]: create an invite link for a user",
		"text": {
			"missing": "Please provide a user ID, username, or tag.",
			"alreadyInGroup": "%1 is already in this chat.",
			"invite": "Telegram bots cannot force-add members. Share this invite link with %1:\n%2",
			"notFound": "User not found."
		}
	},
	"admin": {
		"description": "Add, remove, edit admin role",
		"guide": "   {pn} [add | -a] <uid | @tag | reply>: Add admin role for user\n   {pn} [remove | -r] <uid | @tag | reply>: Remove admin role of user\n   {pn} [list | -l]: List all admins",
		"text": {
			"added": "✅ | Added admin role for %1 users:\n%2",
			"alreadyAdmin": "\n⚠️ | %1 users already have admin role:\n%2",
			"missingIdAdd": "⚠️ | Please enter ID or tag user to add admin role",
			"removed": "✅ | Removed admin role of %1 users:\n%2",
			"notAdmin": "⚠️ | %1 users don't have admin role:\n%2",
			"missingIdRemove": "⚠️ | Please enter ID or tag user to remove admin role",
			"listAdmin": "👑 | List of admins:\n%1",
			"menu": "👑 Admin management\nChoose an action below.",
			"btnList": "📋 List admins",
			"btnAdd": "➕ Add admin",
			"btnRemove": "➖ Remove admin",
			"addHint": "To add an admin, tag them or reply to their message, then send: %1admin add <@tag | user id | reply>",
			"removeHint": "To remove an admin, send: %1admin remove <@tag | user id | reply>"
		}
	},
	"adminonly": {
		"description": "Turn on/off bot-admin-only mode",
		"guide": "{pn} [on | off]: turn on/off admin-only mode\n   {pn} noti [on | off]: turn on/off the notice for non-admins",
		"text": {
			"turnedOn": "Turned on bot-admin-only mode.",
			"turnedOff": "Turned off bot-admin-only mode.",
			"turnedOnNoti": "Turned on notice for non-admins.",
			"turnedOffNoti": "Turned off notice for non-admins.",
			"stateOn": "On",
			"stateOff": "Off",
			"modeLabel": "Bot-admin-only mode: %1",
			"notiLabel": "Notice for non-admins: %1",
			"btnModeOn": "🟢 Mode On",
			"btnModeOff": "🔴 Mode Off",
			"btnNotiOn": "🔔 Notify On",
			"btnNotiOff": "🔕 Notify Off"
		}
	},
	"all": {
		"description": "Mention everyone (or only admins) with a custom message",
		"guide": "{pn} [text]: mention everyone with your text\n   {pn} admin [text]: mention only chat admins",
		"text": {
			"noMembers": "No known members to mention yet. Members are remembered after they speak.",
			"attentionPlease": "Attention please:",
			"noAdmins": "No known administrators in this chat."
		}
	},
	"antichangeinfobox": {
		"description": "Prevent members from changing the chat name or photo",
		"guide": "{pn} avt [on | off]: prevent photo changes on\n   {pn} name [on | off]: prevent name changes on\n   {pn} view: view current settings",
		"text": {
			"on": "Anti-change %1 enabled.",
			"off": "Anti-change %1 disabled.",
			"view": "Anti-change settings:\nPhoto: %1\nName: %2",
			"stateOn": "on",
			"stateOff": "off",
			"btnPhotoOn": "🖼 Photo on",
			"btnPhotoOff": "🖼 Photo off",
			"btnNameOn": "✏️ Name on",
			"btnNameOff": "✏️ Name off"
		}
	},
	"appstore": {
		"description": "Search apps on the App Store and Google Play",
		"guide": "{pn} <app name>: search the App Store",
		"text": {
			"missing": "Please enter an app name.",
			"notFound": "No apps found for \"%1\".",
			"result": "📱 %1\n%2\nDeveloper: %3\nPrice: %4\nStore: %5",
			"artwork": "🖼️ Artwork: %1",
			"developer": "Developer: %1",
			"rating": "Rating: %1 (%2 ratings)",
			"free": "Free",
			"price": "Price: %1",
			"size": "Size: %1",
			"genre": "Genre: %1",
			"version": "Version: %1",
			"updated": "Updated: %1",
			"minOs": "Requires iOS %1+",
			"btnAppStore": "🍎 App Store",
			"btnGooglePlay": "🤖 Google Play",
			"btnDeveloper": "🌐 Developer"
		}
	},
	"avatar": {
		"description": "Get a user's profile photo",
		"guide": "{pn} [empty | @tag | reply | <user id> | @username]: view profile photo",
		"text": {
			"noPhoto": "This user has no profile photo.",
			"notFound": "User not found.",
			"caption": "Profile photo of %1"
		}
	},
	"backupdata": {
		"description": "Export a backup of all bot data, or restore one from a replied .json file",
		"guide": "{pn}: download a JSON backup of users, chats, and global data\n   {pn} restore: reply to a backup .json file to restore its data (asks for confirmation)",
		"text": {
			"sending": "Preparing backup...",
			"restoreNeedReply": "Reply to a backup .json file with {pn} restore to restore data from it.",
			"wrongFile": "⚠️ That reply is not a .json document. Reply to a backup .json file with {pn} restore.",
			"downloadFailed": "⚠️ Couldn't download the replied file. Please try again.",
			"invalidJson": "⚠️ That file is not valid JSON. Make sure it is a backup exported by {pn}.",
			"invalidBackup": "⚠️ Invalid backup file: it must contain users, threads and global arrays, as exported by {pn}.",
			"confirmRestore": "⚠️ Restore this backup?\n\n*%1* users, *%2* chats, *%3* global entries, *%4* dashboard entries\n\nThis *replaces* all current bot data. Tap ✅ Yes to confirm.",
			"restoring": "Restoring backup...",
			"restored": "Restored backup: *%1* users, *%2* chats, *%3* global entries, *%4* dashboard entries.",
			"restoreFailed": "Restore failed. Some collections may already have been replaced; re-export and check before retrying.",
			"cancelled": "Restore cancelled. No data changed.",
			"btnYesRestore": "✅ Yes, restore",
			"btnCancel": "❌ Cancel",
			"backupCaption": "Backup (%1 users, %2 chats)"
		}
	},
	"badwords": {
		"description": "Block bad words in this chat",
		"guide": "{pn} add <word...>: add bad words\n   {pn} remove <word...>: remove bad words\n   {pn} list: list bad words\n   {pn} on | off: enable or disable the filter\n   {pn} action [delete | warn]: choose the action",
		"text": {
			"added": "Added bad word(s): %1",
			"removed": "Removed bad word(s): %1",
			"list": "Bad words in this chat:\n%1",
			"empty": "No bad words configured.",
			"on": "Bad-word filter enabled.",
			"off": "Bad-word filter disabled.",
			"action": "Action set to: %1",
			"detected": "⚠️ %1, please avoid using that word.",
			"btnList": "📋 List words",
			"btnClear": "🧹 Clear all",
			"view": "Bad-word filter:\nStatus: %1\nAction: %2\nWords (%3):\n%4",
			"stateOn": "On",
			"stateOff": "Off",
			"actionDelete": "Delete",
			"actionWarn": "Warn",
			"btnStatusOn": "🟢 Filter: On",
			"btnStatusOff": "🔴 Filter: Off",
			"btnActionDelete": "🗑 Action: Delete",
			"btnActionWarn": "⚠️ Action: Warn",
			"btnConfirmClear": "✅ Yes, clear all",
			"btnCancel": "❌ Cancel",
			"confirmClear": "Clear all bad words in this chat?",
			"alreadyAdded": "Already in the list: %1",
			"notFound": "Not in the list: %1",
			"moreHint": "…and %1 more. Use {pn} remove <word> for the rest."
		}
	},
	"balance": {
		"description": "View your money balance",
		"guide": "{pn} [empty | @tag | reply | <user id>]",
		"text": {
			"balance": "💰 *%1* has *%2* coin(s)."
		}
	},
	"ban": {
		"description": "Ban a member from this chat",
		"guide": "{pn} [@tag | <user id> | reply] [<reason>]: ban a member\n   {pn} check: check banned members and kick them\n   {pn} unban [@tag | <user id> | reply]: unban a member\n   {pn} list: view banned members",
		"text": {
			"notFoundTarget": "⚠️ Please tag, reply to, or enter the ID of the person to ban.",
			"notFoundTargetUnban": "⚠️ Please tag, reply to, or enter the ID of the person to unban.",
			"userNotBanned": "⚠️ User %1 is not banned from this chat.",
			"unbannedSuccess": "✅ Unbanned %1 from this chat.",
			"cantSelfBan": "⚠️ You can't ban yourself!",
			"cantBanAdmin": "❌ You can't ban an administrator!",
			"existedBan": "❌ This person is already banned!",
			"noReason": "No reason",
			"bannedSuccess": "✅ Banned %1 from this chat!",
			"needAdmin": "⚠️ The bot needs administrator rights to remove banned members.",
			"noName": "Telegram user",
			"noData": "📑 There are no banned members in this chat.",
			"listBanned": "📑 Banned members in this chat:\n%1",
			"content": "%1. %2 (%3)\nReason: %4\nBan time: %5\n",
			"needAdminToKick": "⚠️ Member %1 (%2) is banned from this chat, but the bot cannot remove them. Please make the bot an administrator.",
			"bannedKick": "⚠️ %1 was already banned!\nID: %2\nReason: %3\nBan time: %4\n\nThe bot removed this member.",
			"btnListBanned": "📑 Banned members"
		}
	},
	"busy": {
		"description": "Do-not-disturb mode. The bot notifies when you are tagged",
		"guide": "{pn} [empty | <reason>]: turn on do-not-disturb\n   {pn} off: turn off do-not-disturb",
		"text": {
			"turnedOff": "✅ Do-not-disturb mode turned off.",
			"turnedOnWithReason": "✅ Do-not-disturb mode turned on with reason: %1",
			"turnedOnWithoutReason": "✅ Do-not-disturb mode turned on.",
			"alreadyOn": "User %1 is currently busy.",
			"alreadyOnWithReason": "User %1 is currently busy with reason: %2",
			"btnOn": "🔴 I'm busy",
			"btnOff": "🟢 Available"
		}
	},
	"callad": {
		"description": "Call the administrators of this chat",
		"guide": "{pn} [reason]",
		"text": {
			"call": "📢 Calling administrators: %1\nReason: %2",
			"noAdmin": "No administrators found in this chat.",
			"noReason": "No reason given"
		}
	},
	"count": {
		"description": "View message counts of members since the bot joined",
		"guide": "{pn}: view your count\n   {pn} @tag: view tagged users\n   {pn} all [page]: view everyone's counts (buttons or reply with a page number)",
		"text": {
			"count": "Message counts:",
			"endMessage": "Members not listed have sent no messages since the bot joined.",
			"page": "Page [%1/%2]",
			"hint": "Use Prev/Next buttons, or reply with a page number.",
			"reply": "Reply to this message with a page number to see more.",
			"result": "%1 is ranked %2 with %3 messages.",
			"yourResult": "You are ranked %1 with %2 messages in this chat.",
			"invalidPage": "Invalid page number.",
			"btnPrev": "◀ Prev",
			"btnNext": "Next ▶"
		}
	},
	"customrankcard": {
		"description": "Design rank card by your own",
		"guide": "   {pn} [maincolor | subcolor | linecolor | expbarcolor | progresscolor | alphasubcolor | textcolor | namecolor | expcolor | rankcolor | levelcolor | reset] <value>\n   In which:\n  + maincolor | background <value>: main background of the rank card\n  + subcolor <value>: sub background\n  + linecolor <value>: color of the line between main and sub background\n  + expbarcolor <value>: color of the exp bar\n  + progresscolor <value>: color of the current exp bar\n  + alphasubcolor <value>: opacity of sub background (from 0 -> 1)\n  + textcolor <value>: text color (hex color or rgba)\n  + namecolor <value>: name color\n  + expcolor <value>: exp text color\n  + rankcolor <value>: rank color\n  + levelcolor <value>: level color\n    • <value> can be hex color code, rgb, rgba, gradient (colors separated by space) or image url\n   {pn} reset: reset all to default\n   Example:\n    {pn} maincolor #fff000\n    {pn} maincolor #0093E9 #80D0C7\n    {pn} subcolor rgba(255,136,86,0.4)\n    {pn} reset",
		"text": {
			"invalidImage": "Invalid image url, please choose an url with image destination (jpg, jpeg, png, gif)",
			"invalidAttachment": "Invalid attachment, please choose an image file",
			"invalidColor": "Invalid color code, please choose a hex color code (6 digits) or rgba color code",
			"notSupportImage": "Url image is not supported with option \"%1\"",
			"success": "Your changes have been saved, here is a preview",
			"reseted": "All settings have been reset to default",
			"invalidAlpha": "Please choose a number from 0 -> 1"
		}
	},
	"daily": {
		"description": "Receive a daily gift",
		"guide": "{pn}\n   {pn} info: View daily gift information",
		"text": {
			"monday": "Monday",
			"tuesday": "Tuesday",
			"wednesday": "Wednesday",
			"thursday": "Thursday",
			"friday": "Friday",
			"saturday": "Saturday",
			"sunday": "Sunday",
			"alreadyReceived": "You have already received today's gift. Come back tomorrow!",
			"received": "🎁 You received *%1 coin* and *%2 exp*.",
			"btnSchedule": "📅 7-day schedule"
		}
	},
	"emojimean": {
		"description": "Find the meaning of emoji",
		"guide": "{pn} <emoji>: Find the meaning of emoji",
		"text": {
			"missingEmoji": "⚠️ You have not entered an emoji",
			"meaningOfEmoji": "📌 Meaning of emoji %1:\n\n📄 First meaning: %2\n\n📑 More meaning: %3%4\n\n📄 Shortcode: %5\n\n©️ Source: %6\n\n📺 Below are images of the emoji displayed on some platforms:",
			"meaningOfWikipedia": "\n\n📝 React to this message to see the meaning \"%1\" from Wikipedia",
			"meanOfWikipedia": "📑 Meaning of \"%1\" on Wikipedia:\n%2",
			"manyRequest": "⚠️ The bot has sent too many requests, please try again later",
			"notHave": "Not have",
			"sectFirst": "📄 *First meaning*",
			"sectMore": "📑 *More meanings*",
			"wikiHint": "📝 React to this message to see the \"%1\" meaning from Wikipedia",
			"shortcodeLine": "🔖 Shortcode: %1",
			"sourceLine": "©️ Source: %1",
			"btnSource": "🔗 Open on EmojiAll"
		}
	},
	"emojimix": {
		"description": "Mix two emojis into one sticker-style image",
		"guide": "{pn} <emoji1> <emoji2>: mix two emojis",
		"text": {
			"missing": "Please provide two emojis. Example: {pn} 😂 ❤️",
			"failed": "Couldn't mix those emojis."
		}
	},
	"eval": {
		"description": "Evaluate JavaScript code (bot admins only)",
		"guide": "{pn} <code>: run JavaScript and show the result",
		"text": {
			"result": "✅ Result:\n%1"
		}
	},
	"event": {
		"description": "Manage event command files (load, unload, install)",
		"guide": "{pn} load <event file name.js>: (re)load an event file from scripts/events\n{pn} loadall: reload every event file\n{pn} unload <event command name>: unload a loaded event command\n{pn} list: list loaded event commands\n{pn} install <url> <event file name.js>: download, save and load an event file (existing files ask for confirmation)\n{pn} install <event file name.js>: install code from a replied message",
		"text": {
			"missingFileName": "⚠️ | Please enter the event file name you want to reload. Example: {pn} load <file.js>",
			"loaded": "✅ | Loaded event command \"%1\" successfully",
			"loadedError": "❌ | Failed to load event command \"%1\"\n%2: %3",
			"loadedSuccess": "✅ | Loaded %1 event command(s) successfully",
			"loadedFail": "❌ | Failed to load %1 event command(s)\n%2",
			"missingCommandNameUnload": "⚠️ | Please enter the event command name you want to unload",
			"notLoaded": "⚠️ | Event command \"%1\" is not loaded",
			"unloaded": "✅ | Unloaded event command \"%1\" successfully",
			"missingUrlCodeOrFileName": "⚠️ | Please enter a url or code and the event file name you want to install",
			"missingFileNameInstall": "⚠️ | Please enter the file name to save the command (with .js extension)",
			"invalidUrlOrCode": "⚠️ | Unable to get command code",
			"invalidFileName": "⚠️ | Invalid event file name",
			"alreadExist": "⚠️ | The event file \"`%1`\" already exists. Overwrite the old file?\nTap ✅ Yes to overwrite or ❌ No to cancel.",
			"cancelled": "Cancelled.",
			"installed": "✅ | Installed event command \"%1\" successfully, the file is saved at `%2`",
			"installedError": "❌ | Failed to install event command \"%1\"\n%2: %3",
			"missingFile": "⚠️ | Event file \"`%1`\" not found in scripts/events",
			"emptyList": "No event commands are currently loaded.",
			"list": "Loaded event commands (%1):\n%2",
			"btnReloadEvent": "🔄 %1"
		}
	},
	"filteruser": {
		"description": "Filter inactive members by message count",
		"guide": "{pn} [<number of messages>]: remove members with fewer messages than the number",
		"text": {
			"needAdmin": "⚠️ Please make the bot an administrator of this chat.",
			"confirm": "⚠️ Remove members with fewer than *%1* messages? Tap ✅ Yes or react to confirm.",
			"cancelled": "Cancelled. Nobody removed.",
			"kickByMsg": "✅ Removed %1 member(s) with fewer than %2 messages.",
			"kickError": "❌ Failed to remove %1 member(s):\n%2",
			"noMsg": "✅ No members with fewer than %1 messages.",
			"btnYesRemove": "✅ Yes, remove them",
			"btnCancel": "❌ Cancel"
		}
	},
	"guessnumber": {
		"description": "Guess the number game",
		"guide": "{pn} [4 | 5 | 6] [single | multi]: start a game\n   Reply to the game message with your guess\n   {pn} rank <page>: view the ranking\n   {pn} info [<user id> | @tag | reply]: view a player's stats\n   {pn} reset: reset the ranking (bot admins only)",
		"text": {
			"charts": "🏆 Ranking:\n%1\nPage %2/%3",
			"noScore": "⭕ No one has scored yet.",
			"noPermissionReset": "⚠️ You don't have permission to reset the ranking.",
			"notFoundUser": "⚠️ User %1 is not in the ranking.",
			"userRankInfo": "🏆 Ranking info:\nName: %1\nScore: %2\nGames: %3\nWins: %4\nLosses: %5\nWin rate: %6%\nTotal time: %7",
			"resetRankSuccess": "✅ Ranking reset.",
			"invalidCol": "⚠️ Digits must be 4, 5, or 6.",
			"invalidMode": "⚠️ Mode must be single or multi.",
			"created": "🎮 Guess the number game started!\nDigits: %1\nGuesses: %2\nReply to this message with a %1-digit guess. Each digit is used once.",
			"invalidNumbers": "⚠️ Please enter %1 digits with no repeats.",
			"win": "🎉 %1 guessed %2 in %3 tries and earned %4 point(s)!",
			"loss": "🤦 You lost. The number was %1.",
			"hint": "Hint: %1 correct digit(s), %2 in the correct place. Guesses left: %3",
			"notYourGame": "Only the game creator can play in single mode.",
			"joinBtn": "🎮 Join game",
			"notParticipant": "⚠️ Tap 🎮 Join first to play this game.",
			"playersLine": "Players joined: %1",
			"menuTitle": "🎮 Guess the number\nChoose a mode to start, or check the ranking.",
			"btnSingle": "Single · %1 digits",
			"btnMulti": "Multi · %1 digits",
			"btnRank": "🏆 Rank"
		}
	},
	"help": {
		"description": "View command usage",
		"guide": "{pn} [empty | <page number> | <command name>]\n   {pn} <command name> [-u | usage | -g | guide]: only show command usage\n   {pn} <command name> [-i | info]: only show command info\n   {pn} <command name> [-r | role]: only show command role\n   {pn} <command name> [-a | alias]: only show command alias",
		"text": {
			"commandNotFound": "Command \"%1\" does not exist",
			"pageNotFound": "Page %1 does not exist",
			"doNotHave": "None",
			"commandsList": "Commands list",
			"pageLine": "Page [%1/%2]",
			"currentlyHas": "Currently, the bot has %1 commands that can be used",
			"typePage": "» Type %1help <page> to view pages",
			"typeCommand": "» Type %1help <command> for details",
			"btnPrev": "◀ Prev",
			"btnNext": "Next ▶",
			"btnBack": "⬅ Back to list",
			"role0": "0 (All users)",
			"role1": "1 (Group admin)",
			"role2": "2 (Bot admin)",
			"noDescription": "No description",
			"unknownAuthor": "Unknown",
			"descLine": "│ Description: %1",
			"aliasesLine": "│ Other names: %1",
			"versionLine": "│ Version: %1",
			"roleLine": "│ Role: %1",
			"cooldownLine": "│ Cooldown: %1s",
			"authorLine": "│ Author: %1",
			"categoryLine": "│ Category: %1",
			"nameLine": "│ Name: %1",
			"usageTitle": "╭── USAGE ────",
			"infoTitle": "╭── INFO ────",
			"roleTitle": "╭── ROLE ────",
			"aliasTitle": "╭── ALIAS ────",
			"nameTitle": "╭── NAME ────",
			"infoSection": "├── INFO",
			"usageSection": "├── USAGE",
			"notesSection": "├── NOTES",
			"notesChange": "│ Content inside <...> can be changed",
			"notesChoose": "│ Content inside [a|b|c] means a or b or c",
			"sectionClose": "╰──────────────",
			"categorizedHeader": "🤖 TeleBot commands (%1)",
			"categorizedFooter": "Type %1help <command> for details.",
			"helloLine": "Hello, %1!\nHere's My Command List",
			"totalCommands": "Total Commands: %1",
			"permissionLine": "» Permission: %1",
			"timeLine": "» Time per command: %1 seconds",
			"usageGuideLabel": "» Usage guide:",
			"notesLabel": "» Notes:",
			"noteChangeV2": "• The content inside <XXXXX> can be changed",
			"noteChooseV2": "• The content inside [a|b|c] is a or b or c",
			"descLineV2": "» Description: %1",
			"aliasesLineV2": "» Other names: %1",
			"categoryLineV2": "» Category: %1",
			"versionLineV2": "» Version: %1",
			"authorLineV2": "» Author: %1",
			"nameLineV2": "Name: %1"
		}
	},
	"ignoreonlyad": {
		"description": "Add or remove commands ignored by bot-admin-only mode",
		"guide": "{pn} <command...>: add commands to ignore list\n   {pn} remove <command...>: remove commands from ignore list\n   {pn} list: show ignore list",
		"text": {
			"list": "Commands ignored in admin-only mode:\n%1",
			"empty": "The ignore list is empty.",
			"added": "Added: %1",
			"removed": "Removed: %1",
			"menu": "🛡️ Bot-admin-only mode: %1\nIgnored commands: %2",
			"stateOn": "ON",
			"stateOff": "OFF",
			"btnOn": "✅ On",
			"btnOff": "❌ Off"
		}
	},
	"ignoreonlyadbox": {
		"description": "Add or remove commands ignored by group-admin-only mode",
		"guide": "{pn} <chat id> <command...>: add commands to ignore list for a chat\n   {pn} remove <chat id> <command...>: remove commands\n   {pn} list <chat id>: show ignore list\n   Omit the chat id to use the current chat.",
		"text": {
			"list": "Commands ignored in admin-only mode for chat %1:\n%2",
			"empty": "The ignore list is empty.",
			"added": "Added to chat %1: %2",
			"removed": "Removed from chat %1: %2",
			"menu": "🛡️ Group-admin-only mode in this chat: %1\nIgnored commands: %2",
			"stateOn": "ON",
			"stateOff": "OFF",
			"btnOn": "✅ On",
			"btnOff": "❌ Off"
		}
	},
	"jsontomongodb": {
		"description": "Export the current database as a MongoDB-importable JSON dump",
		"guide": "{pn}: export all current data (users, threads, global, dashboard) as one JSON dump keyed by collection name, ready to import into MongoDB. This bot has no MongoDB driver, so no live migration is performed.",
		"text": {
			"error": "❌ Failed to export MongoDB dump:\n%1",
			"success": "✅ Exported current database as a MongoDB-importable JSON dump:\n• users: %1 documents\n• threads: %2 documents\n• global: %3 documents\n• dashboard: %4 documents\n\nFile layout: one JSON object keyed by collection name ({ users: [...], threads: [...], global: [...], dashboard: [...] }).\nImport: extract each array and run e.g. `mongoimport --db telebot --collection users --jsonArray --file users.json` (or import each array via Compass/MongoDB Atlas).\n\nNote: no live migration was performed — this bot has no MongoDB driver/backend and must not fake one. The live backend is selected via config.json `database.type` (see database/connectDB.js); current type: %5."
		}
	},
	"jsontosqlite": {
		"description": "Export the current database as a SQLite file",
		"guide": "{pn}: export all current data (users, threads, global, dashboard) into a real .sqlite file download. Works regardless of the live backend in config.json; this is a snapshot export only and does not change the live database.",
		"text": {
			"error": "❌ Failed to export SQLite database:\n%1",
			"success": "✅ Exported current database to SQLite:\n• Users: %1\n• Threads: %2\n• Global: %3\n• Dashboard: %4\n\nTables: users(id, data), threads(id, data), global(id, data), dashboard(id, data) — same layout as database/connectDB.js.\nCurrent database.type: %5 (snapshot only; live backend unchanged)"
		}
	},
	"kick": {
		"description": "Remove a member from this chat (they can rejoin later)",
		"guide": "{pn} [@tag | <user id> | reply]: kick a member",
		"text": {
			"notFoundTarget": "⚠️ Please tag, reply to, or enter the ID of the member to kick.",
			"cantSelfKick": "⚠️ You can't kick yourself!",
			"cantKickAdmin": "❌ You can't kick an administrator!",
			"kicked": "✅ Kicked %1 from this chat.",
			"needAdmin": "⚠️ The bot needs administrator rights to kick members."
		}
	},
	"loadconfig": {
		"description": "Reload config files from disk",
		"guide": "{pn} [empty]: reload config.json and configCommands.json",
		"text": {
			"reloaded": "Reloaded config files."
		}
	},
	"moon": {
		"description": "View the moon image on the night you choose (dd/mm/yyyy)",
		"guide": "{pn} <day/month/year>\n   {pn} <day/month/year> <caption>",
		"text": {
			"invalidDateFormat": "Please enter a valid date in DD/MM/YYYY format",
			"error": "An error occurred while getting the moon image of %1",
			"invalidDate": "%1 is not a valid date",
			"caption": "- Moon image on %1",
			"menuTitle": "🌙 Choose a date:",
			"btn_today": "Today",
			"btn_yesterday": "Yesterday",
			"btn_tomorrow": "Tomorrow"
		}
	},
	"notification": {
		"description": "Send a notification to all known chats",
		"guide": "{pn} <message>: broadcast to all known groups\n   {pn} private <message>: broadcast to all known private chats\n   {pn} confirm: confirm the last broadcast",
		"text": {
			"confirm": "Send this notification to *%1* chat(s)?\n\n%2\n\nTap ✅ Send or react to this message to confirm.",
			"cancelled": "Broadcast cancelled.",
			"sending": "Sending notification...",
			"success": "Notification sent to %1 chat(s). Failed: %2",
			"missing": "Please enter a message.",
			"btnSend": "✅ Send",
			"btnCancel": "❌ Cancel",
			"menuTitle": "📢 Broadcast a notification\nChoose who should receive it.",
			"btnAllChats": "📢 All chats",
			"btnPrivateChats": "🔒 Private chats",
			"btnHelp": "❔ Help",
			"menuAllHint": "To broadcast to all chats, send:\n{pn} <message>\nYou'll be asked to confirm.",
			"menuPrivateHint": "To broadcast to private chats, send:\n{pn} private <message>\nYou'll be asked to confirm.",
			"menuHelp": "Usage:\n{pn} <message>: all chats\n{pn} private <message>: private chats\n{pn} confirm: confirm the last broadcast"
		}
	},
	"onlyadminbox": {
		"description": "Turn on/off group-admin-only mode for this chat",
		"guide": "{pn} [on | off]: turn on/off admin-only mode\n   {pn} noti [on | off]: turn on/off the notice for non-admins",
		"text": {
			"turnedOn": "Turned on group-admin-only mode.",
			"turnedOff": "Turned off group-admin-only mode.",
			"turnedOnNoti": "Turned on notice for non-admins.",
			"turnedOffNoti": "Turned off notice for non-admins.",
			"syntaxError": "Syntax error, only use {pn} on or {pn} off",
			"stateOn": "🛡️ Group-admin-only mode is currently ON.",
			"stateOff": "🛡️ Group-admin-only mode is currently OFF.",
			"btnOn": "✅ On",
			"btnOff": "❌ Off"
		}
	},
	"prefix": {
		"description": "View or change the command prefix for this chat",
		"guide": "{pn}: view the current prefix\n   {pn} <new prefix>: set a new prefix for this chat (group admins only)\n   {pn} default: reset to the global prefix",
		"text": {
			"current": "Current prefix: %1\nGlobal prefix: %2",
			"changed": "Prefix changed to: %1",
			"reset": "Prefix reset to the global prefix: %1",
			"noPermission": "Only group administrators can change the prefix.",
			"missing": "Please enter a new prefix.",
			"pickHint": "Quick set (or use {pn} <new prefix>):",
			"btnReset": "🔄 Default prefix"
		}
	},
	"rank": {
		"description": "View your level or the level of the tagged person. You can tag many people",
		"guide": "   {pn} [empty | @tags]",
		"text": {
			"rankCard": "【 *RANK* 】\n*Name:* %1\n*Level:* %2\n*EXP:* %3 / %4\n*Rank:* %5\n[%6]"
		}
	},
	"rankup": {
		"description": "Turn on/off level up notifications",
		"guide": "{pn} [on | off]",
		"text": {
			"syntaxError": "Syntax error, only use {pn} on or {pn} off",
			"turnedOn": "Turned on level up notifications",
			"turnedOff": "Turned off level up notifications",
			"notiMessage": "🎉 Congratulations {userName}! You reached level %1.",
			"stateOn": "🔔 Level-up notifications are ON.",
			"stateOff": "🔕 Level-up notifications are OFF.",
			"btnOn": "✅ On",
			"btnOff": "❌ Off"
		}
	},
	"refresh": {
		"description": "Refresh chat information (name and administrators)",
		"guide": "{pn}",
		"text": {
			"done": "Refreshed chat info: %1 (%2 administrators)",
			"failed": "Couldn't refresh chat info. Make sure the bot is in this chat."
		}
	},
	"restart": {
		"description": "Restart the bot",
		"guide": "{pn}: restart the bot (asks for confirmation)\n   {pn} -f: restart immediately without confirmation",
		"text": {
			"restartting": "🔄 Restarting bot...",
			"confirmRestart": "⚠️ Restart the bot now?",
			"btnYesRestart": "✅ Yes, restart",
			"btnCancel": "❌ Cancel",
			"cancelled": "⌛ Restart cancelled."
		}
	},
	"rules": {
		"description": "Create, view, edit, move, and delete group rules",
		"guide": "{pn} [add | -a] <rule>: add a rule\n   {pn}: view group rules\n   {pn} [edit | -e] <n> <content>: edit rule n\n   {pn} [move | -m] <n1> <n2>: swap rules\n   {pn} [delete | -d] <n>: delete rule n\n   {pn} [remove | -r]: delete all rules",
		"text": {
			"yourRules": "Group rules:\n%1",
			"noRules": "This group has no rules yet. Add one with: %1rules add <rule>",
			"noPermissionAdd": "Only administrators can add rules.",
			"noContent": "Please enter the rule content.",
			"success": "Rule added.",
			"noPermissionEdit": "Only administrators can edit rules.",
			"invalidNumber": "Please enter a rule number.",
			"rulesNotExist": "Rule %1 does not exist.",
			"numberRules": "This group has %1 rule(s).",
			"noContentEdit": "Please enter the new content for rule %1.",
			"successEdit": "Rule %1 updated to: %2",
			"noPermissionMove": "Only administrators can move rules.",
			"invalidNumberMove": "Please enter two rule numbers to swap.",
			"sameNumberMove": "Cannot swap the same rule.",
			"rulesNotExistMove2": "Rules %1 and %2 do not both exist.",
			"successMove": "Swapped rules %1 and %2.",
			"noPermissionDelete": "Only administrators can delete rules.",
			"invalidNumberDelete": "Please enter the rule number to delete.",
			"successDelete": "Deleted rule %1: %2",
			"noPermissionRemove": "Only administrators can remove all rules.",
			"confirmRemove": "⚠️ Delete *all* rules in this chat? Tap ✅ Yes or react to this message to confirm.",
			"cancelled": "Cancelled. Rules kept.",
			"successRemove": "All rules deleted.",
			"invalidNumberView": "Please enter the rule number to view.",
			"btnYesDeleteAll": "✅ Yes, delete all",
			"btnCancel": "❌ Cancel",
			"btnAddRule": "➕ Add rule",
			"btnClearRules": "🗑 Delete all",
			"addHint": "To add a rule, send: %1rules add <rule>"
		}
	},
	"sendnoti": {
		"description": "Create and send notifications to groups you manage",
		"guide": "{pn} create <groupName>: create a notification group\n   {pn} add <groupName>: add the current chat to a notification group (group admins only)\n   {pn} list: list your notification groups\n   {pn} info <groupName>: view a notification group\n   {pn} delete <groupName>: remove the current chat from a group (creator only)\n   {pn} send <groupName> | <message>: send to all chats in the group\n   {pn} remove <groupName>: delete a notification group (creator only)",
		"text": {
			"missingGroupName": "Please enter a notification group name.",
			"groupNameExists": "You already created a notification group named \"%1\".",
			"createdGroup": "Created notification group:\nName: %1\nID: %2",
			"groupNameNotExists": "You have not created or joined a notification group named: %1",
			"notAdmin": "You are not an administrator of this chat.",
			"added": "Added this chat to notification group: %1",
			"notInGroup": "This chat is not in notification group %1.",
			"emptyList": "You have not created or joined any notification group.",
			"showList": "Your notification groups:\n%1",
			"deleted": "Removed this chat from notification group: %1",
			"removed": "Deleted notification group: %1",
			"missingGroupNameToSend": "Please enter the notification group name and message: send <name> | <message>",
			"groupIsEmpty": "Notification group \"%1\" is empty.",
			"sending": "Sending to %1 chats...",
			"success": "Sent to %1 chat(s) in \"%2\". Failed: %3",
			"groupInfo": "Group: %1\nID: %2\nCreated: %3\nChats: %4",
			"menuTitle": "📣 Notification groups\nCreate a group, list yours, or view help.",
			"btnCreate": "➕ Create",
			"btnList": "📋 List",
			"btnHelp": "❔ Help",
			"menuCreateHint": "To create a group, send:\n{pn} create <group name>",
			"menuHelp": "Usage:\n{pn} create <name>\n{pn} add <name>\n{pn} list\n{pn} info <name>\n{pn} send <name> | <message>\n{pn} delete <name>\n{pn} remove <name>"
		}
	},
	"setalias": {
		"description": "Set custom aliases for commands in this chat or globally",
		"guide": "{pn} <command> <alias...>: add aliases for a command in this chat\n   {pn} <command> -d <alias...>: remove aliases\n   {pn} global <command> <alias...>: set a global alias (bot admins only)\n   {pn} list: list aliases in this chat",
		"text": {
			"commandNotFound": "Command \"%1\" was not found.",
			"aliasExists": "Alias \"%1\" already exists.",
			"added": "Added alias(es) %2 for command \"%1\".",
			"removed": "Removed alias(es) %2 from command \"%1\".",
			"empty": "This chat has no custom aliases.",
			"list": "Custom aliases in this chat:\n%1",
			"noPermission": "Only bot administrators can set global aliases.",
			"savedGlobal": "Saved global alias(es) %2 for command \"%1\".",
			"btnRemove": "🗑 Remove %1"
		}
	},
	"setavt": {
		"description": "Set the bot profile photo from a photo or image URL",
		"guide": "{pn} <image url>: set profile photo from URL\n   Or reply to a photo message with {pn}",
		"text": {
			"done": "Profile photo updated.",
			"missing": "Send an image URL or reply to a photo.",
			"failed": "Failed to set the profile photo. The bot may need the right to change its profile photo."
		}
	},
	"setlang": {
		"description": "Set the language for this chat",
		"guide": "{pn} <en|ne|ko>: set YOUR language (anyone, any chat)\n{pn} <lang> -g: set language for this group (group admins)\n{pn} auto: clear your preference (follow group)\n{pn} auto -g: group follows each user's preference (group admins)\n{pn}: show current settings",
		"text": {
			"changed": "Language set to: %1",
			"unsupported": "Unsupported language \"%1\". Available: en, ne, ko",
			"personalSet": "Your preferred language is now: %1",
			"groupSet": "Group language set to: %1",
			"groupAuto": "Group language set to auto — each user's own preference wins (then global).",
			"personalAuto": "Your preference cleared — using the group/global language.",
			"noPermissionGroup": "Only group administrators can set the group language (use -g).",
			"viewPersonal": "Personal: %1",
			"viewGroup": "Group: %1",
			"viewEffective": "Effective for you: %1",
			"noneWord": "none",
			"menuTitle": "🌐 Language settings",
			"btnAuto": "Auto",
			"lang_en": "English",
			"lang_ne": "नेपाली",
			"lang_ko": "한국어"
		}
	},
	"setleave": {
		"description": "Customize the leave message for members who leave",
		"guide": "{pn} <text>: set the leave text. Placeholders: {userName}, {userNameTag}, {boxName}, {threadName}, {type}, {time}, {session}\n   {pn} file <image url>: set a leave attachment URL\n   {pn} on: enable leave messages\n   {pn} off: disable leave messages\n   {pn} reset: reset to defaults\n   {pn} view: view the current leave message",
		"text": {
			"changed": "Leave message updated.",
			"changedFile": "Leave attachment updated.",
			"turnedOn": "Leave messages enabled.",
			"turnedOff": "Leave messages disabled.",
			"reset": "Leave message reset.",
			"view": "Leave message:\n%1\nEnabled: %2",
			"btnOn": "✅ On",
			"btnOff": "❌ Off",
			"btnReset": "🔄 Reset"
		}
	},
	"setrankup": {
		"description": "Configure the rank-up message for this chat",
		"guide": "{pn} text <message>: set the rank-up text. Placeholders: {userName}, {userNameTag}, {oldRank}, {currentRank}\n   {pn} file <image url>: set a rank-up attachment URL\n   {pn} reset: reset rank-up config",
		"text": {
			"changedMessage": "Rank-up message updated: %1",
			"changedFile": "Rank-up attachment updated.",
			"reset": "Rank-up config reset.",
			"missingAttachment": "Please provide an image URL.",
			"useUrlHint": "Use a URL for the attachment: {pn} file <image url>",
			"view": "Rank-up message:\n%1\nAttachments: %2",
			"btnReset": "🔄 Reset rank-up"
		}
	},
	"setrole": {
		"description": "Edit the role of a command in this chat",
		"guide": "{pn} <commandName> <new role>: set a new role for a command\n   new role = 0: everyone can use it\n   new role = 1: group admins only\n   new role = default: reset to the command default\n   {pn} [viewrole | view | show]: view edited commands",
		"text": {
			"noEditedCommand": "✅ Your group has no edited commands.",
			"editedCommand": "⚠️ Commands with edited roles in this chat:\n",
			"noPermission": "❗ Only group administrators can use this command.",
			"commandNotFound": "Command \"%1\" not found.",
			"noChangeRole": "❗ Can't change the role of command \"%1\".",
			"resetRole": "Reset role of command \"%1\" to default.",
			"changedRole": "Changed role of command \"%1\" to %2.",
			"btnReset": "↩️ Reset %1"
		}
	},
	"setwelcome": {
		"description": "Customize the welcome message for new members",
		"guide": "{pn} <text>: set the welcome text. Placeholders: {userName}, {userNameTag}, {boxName}, {threadName}, {session}, {multiple}\n   {pn} file <image url>: set a welcome attachment URL\n   {pn} on: enable welcome messages\n   {pn} off: disable welcome messages\n   {pn} reset: reset to defaults\n   {pn} view: view the current welcome message",
		"text": {
			"changed": "Welcome message updated.",
			"changedFile": "Welcome attachment updated.",
			"turnedOn": "Welcome messages enabled.",
			"turnedOff": "Welcome messages disabled.",
			"reset": "Welcome message reset.",
			"view": "Welcome message:\n%1\nEnabled: %2",
			"btnOn": "✅ On",
			"btnOff": "❌ Off",
			"btnReset": "🔄 Reset"
		}
	},
	"shell": {
		"description": "Run a shell command on the server (bot admins only)",
		"guide": "{pn} <command>"
	},
	"shortcut": {
		"description": "Add a text shortcut for this chat",
		"guide": "{pn} add <word> => <content>: add a shortcut\n   {pn} del <word>: delete a shortcut\n   {pn} remove: delete all shortcuts in this chat (group admins only)\n   {pn} list [start|end|contain <keyword>]: list shortcuts",
		"text": {
			"missingContent": "Please enter the shortcut content. Example: {pn} add hi => Hello everyone",
			"shortcutExists": "Shortcut \"%1\" already exists. Tap ✅ Yes or react to this message to replace it.",
			"cancelled": "Cancelled.",
			"shortcutExistsByOther": "Shortcut \"%1\" was added by another member. Please choose another keyword.",
			"added": "Added shortcut %1 => %2",
			"addedAttachment": " with %1 attachment(s)",
			"missingKey": "Please enter the shortcut keyword to delete.",
			"notFound": "No shortcut found for \"%1\" in this chat.",
			"onlyAdmin": "Only administrators can delete shortcuts added by others.",
			"deleted": "Deleted shortcut %1",
			"empty": "This chat has no shortcuts.",
			"list": "Shortcuts:\n%1",
			"onlyAdminRemoveAll": "Only group administrators can remove all shortcuts.",
			"confirmRemoveAll": "Remove *all* shortcuts in this chat? Tap ✅ Yes or react to confirm.",
			"removedAll": "All shortcuts removed.",
			"btnYes": "✅ Yes",
			"btnCancel": "❌ Cancel",
			"btnDelete": "🗑 Delete %1"
		}
	},
	"sorthelp": {
		"description": "View commands grouped by category as an image",
		"guide": "{pn}: choose sorting method with buttons\n   {pn} -c: set Category mode immediately\n   {pn} -n: set Name mode immediately\n   {pn} -f: toggle sorting method immediately",
		"text": {
			"titleLine": "TeleBot-V3 Commands (%1)",
			"textHeader": "📚 Command categories (%1)",
			"textFooter": "Type %1help <command> for details.",
			"chooseMethod": "Choose sorting method:\nCurrent method: %1",
			"btnCategory": "Category",
			"btnName": "Name",
			"updatedCategory": "Sorting method has been updated to Category.",
			"updatedName": "Sorting method has been updated to Name."
		}
	},
	"start": {
		"description": "Show the bot welcome message",
		"guide": "{pn}",
		"text": {
			"welcome": "👋 Hello {userName}!\n\nI'm *{botName}*, a modular Telegram bot.\nPrefix: `{prefix}`\nType `{prefix}help` to see all commands.",
			"btnCommands": "📖 Commands",
			"btnAddGroup": "➕ Add to group"
		}
	},
	"thread": {
		"description": "Manage chats in the bot system",
		"guide": "{pn} [find | -f | search | -s] <name>: search chats by name\n   {pn} [ban | -b] [<chat id> | empty] <reason>: ban a chat from the bot\n   {pn} unban [<chat id> | empty]: unban a chat\n   {pn} info [<chat id> | empty]: view chat info",
		"text": {
			"found": "🔎 Found %1 chat(s) matching \"%2\":\n%3",
			"notFound": "❌ No chat found matching \"%1\".",
			"hasBanned": "Chat [%1 | %2] is already banned:\nReason: %3\nTime: %4",
			"banned": "Banned chat [%1 | %2].\nReason: %3\nTime: %4",
			"notBanned": "Chat [%1 | %2] is not banned.",
			"unbanned": "Unbanned chat [%1 | %2].",
			"missingReason": "A ban reason is required.",
			"info": "» Chat ID: %1\n» Name: %2\n» Type: %3\n» Members known: %4\n» Admins: %5\n» Total messages: %6%7",
			"menuTitle": "🧵 Choose an action:",
			"btn_find": "🔍 Find",
			"btn_info": "ℹ️ Info (this chat)",
			"btn_ban": "🚫 Ban",
			"btn_unban": "✅ Unban (this chat)",
			"hint_find": "Usage: {pn} find <name> (or {pn} find -j)",
			"hint_ban": "Usage: {pn} ban [<chat id>] <reason>"
		}
	},
	"tid": {
		"description": "View the chat ID of this chat",
		"guide": "{pn}"
	},
	"translate": {
		"description": "Translate text",
		"guide": "{pn} -<lang> <text>: translate to a language\n{pn} <text>: translate to English\nReply to a message with {pn} -<lang> to translate it",
		"text": {
			"missing": "Enter a target language and text. Example: {pn} vi Hello world",
			"failed": "Translation failed. Please try again.",
			"loading": "⏳ Translating…",
			"invalidLang": "⚠️ \"%1\" isn't a supported language code."
		}
	},
	"uid": {
		"description": "View the Telegram user ID",
		"guide": "{pn}: view your user ID\n   {pn} @tag: view tagged users' IDs\n   {pn} <user id>: view info for that ID\n   Reply to someone's message with this command to view their ID",
		"text": {
			"syntaxError": "Please tag the person you want to view uid or leave it blank to view your own uid"
		}
	},
	"unsend": {
		"description": "Delete a bot message. Reply to the message with this command",
		"guide": "{pn}: reply to a bot message to delete it",
		"text": {
			"missing": "Reply to a bot message with this command.",
			"notBot": "Only bot messages can be deleted with this command.",
			"done": "Message deleted."
		}
	},
	"update": {
		"description": "Update the bot from git and restart",
		"guide": "{pn}: git pull and restart (requires a git repository)",
		"text": {
			"notRepo": "This folder is not a git repository.",
			"updating": "Updating...",
			"updated": "Updated. Restarting...",
			"noChanges": "Already up to date."
		}
	},
	"user": {
		"description": "Manage users in the bot system",
		"guide": "{pn} [find | -f | search | -s] <name>: search users by name\n   {pn} [ban | -b] [<user id> | @tag | reply] <reason>: ban a user from the bot\n   {pn} unban [<user id> | @tag | reply]: unban a user\n   {pn} info <user id>: view user info",
		"text": {
			"noUserFound": "❌ No user found matching \"%1\".",
			"userFound": "🔎 Found %1 user(s) matching \"%2\":\n%3",
			"uidRequired": "User ID is required. Use: user ban <id> <reason>, tag, or reply.",
			"reasonRequired": "A ban reason is required.",
			"userHasBanned": "User [%1 | %2] is already banned:\nReason: %3\nDate: %4",
			"userBanned": "Banned user [%1 | %2]:\nReason: %3\nDate: %4",
			"uidRequiredUnban": "User ID is required to unban.",
			"userNotBanned": "User [%1 | %2] is not banned.",
			"userUnbanned": "Unbanned user [%1 | %2].",
			"info": "User %1\nName: %2\nUsername: %3\nEXP: %4\nCoin: %5\nBanned: %6",
			"menuTitle": "👤 Choose an action:",
			"btn_find": "🔍 Find",
			"btn_info": "👤 My info",
			"btn_ban": "🚫 Ban",
			"btn_unban": "✅ Unban",
			"hint_find": "Usage: {pn} find <keyword>",
			"hint_ban": "Usage: {pn} ban <id> <reason>",
			"hint_unban": "Usage: {pn} unban <id>"
		}
	},
	"warn": {
		"description": "Warn a member. After 3 warnings the member is banned from the chat",
		"guide": "{pn} @tag <reason>: warn a member\n   {pn} list: view warned members\n   {pn} listban: view members warned to the limit\n   {pn} info [@tag | <user id> | reply]: view warnings\n   {pn} unban [@tag | <user id> | reply]: unban and clear warnings\n   {pn} unwarn [@tag | <user id> | reply] [<number>]: remove a warning\n   {pn} reset: reset all warning data",
		"text": {
			"list": "Warned members:\n%1\n\nUse \"%2warn info\" to see details.",
			"listBan": "Members warned to the limit and banned:\n%1",
			"listEmpty": "No warned members in this chat.",
			"listBanEmpty": "No members banned by warnings in this chat.",
			"invalidUid": "Please enter a valid user ID.",
			"noData": "No data.",
			"noPermission": "❌ Only group administrators can unban members.",
			"invalidUid2": "⚠️ Please enter a valid user ID to unban.",
			"notBanned": "⚠️ User %1 is not banned from this chat.",
			"unbanSuccess": "✅ Unbanned member [%1 | %2]. They can join again.",
			"noPermission2": "❌ Only group administrators can remove warnings.",
			"invalidUid3": "⚠️ Please enter a user ID or tag the member.",
			"noData2": "⚠️ User %1 has no warning data.",
			"notEnoughWarn": "❌ User %1 only has %2 warning(s).",
			"unwarnSuccess": "✅ Removed warning %1 of member [%2 | %3].",
			"noPermission3": "❌ Only group administrators can reset warning data.",
			"resetWarnSuccess": "✅ Warning data reset.",
			"noPermission4": "❌ Only group administrators can warn members.",
			"invalidUid4": "⚠️ Tag or reply to the member you want to warn.",
			"warnSuccess": "⚠️ Warned %1 (warning %2)\n- ID: %3\n- Reason: %4\n- Time: %5\nThis member reached the warning limit and was banned. Use \"%6warn unban <id>\" to unban.",
			"warnSuccess2": "⚠️ Warned %1 (warning %2)\n- ID: %3\n- Reason: %4\n- Time: %5\n%6 more warning(s) will ban this member.",
			"noPermission5": "⚠️ The bot needs administrator rights to remove banned members.",
			"hasBanned": "⚠️ The following members were already banned by warnings:\n%1",
			"failedKick": "⚠️ Failed to remove these members:\n%1",
			"userNotInGroup": "⚠️ User \"%1\" is not in this chat.",
			"infoLine": "%1 (%2): %3 warning(s)",
			"menu": "⚠️ Warning management\nChoose a list to view.",
			"btnListWarned": "📋 Warned members",
			"btnListBan": "🚫 Reached limit"
		}
	},
	"weather": {
		"description": "View the weather for a city",
		"guide": "{pn} <city>: detailed weather card + 5-day forecast",
		"text": {
			"missing": "Please enter a city name.",
			"notConfigured": "Weather is not configured. Set externalApis.openWeatherApiKey in config.json.",
			"failed": "Couldn't get the weather. Check the city name.",
			"report": "🌤️ Weather in %1, %2\n%3\nTemperature: %4°C (feels like %5°C)\nHumidity: %6%\nWind: %7 m/s",
			"condClear": "Clear sky",
			"condCloudy": "Cloudy",
			"condFog": "Fog",
			"condDrizzle": "Drizzle",
			"condRain": "Rain",
			"condSnow": "Snow",
			"condThunder": "Thunderstorm",
			"lblHumidity": "Humidity",
			"lblWind": "Wind",
			"lblPressure": "Pressure",
			"lblSunrise": "Sunrise",
			"lblSunset": "Sunset",
			"lblAir": "Air quality",
			"lblFeels": "Feels like",
			"aqiGood": "Good",
			"aqiModerate": "Moderate",
			"aqiUsG": "Unhealthy for sensitive groups",
			"aqiUnhealthy": "Unhealthy",
			"aqiVeryUnhealthy": "Very unhealthy",
			"aqiHazardous": "Hazardous",
			"forecastTitle": "📅 5-day forecast",
			"rainChance": "💧 %1%",
			"forecastDayLine": "%1: %2° / %3° (%4)",
			"cityKathmandu": "Kathmandu",
			"citySeoul": "Seoul",
			"cityLondon": "London",
			"cityNewYork": "New York",
			"cityTokyo": "Tokyo"
		}
	},
	"__categories": {
		"admin": "Admin",
		"config": "Config",
		"owner": "Owner",
		"info": "Information",
		"media": "Media",
		"game": "Game",
		"economy": "Economy",
		"rank": "Rank",
		"ai": "AI",
		"image": "Image",
		"utility": "Utility"
	},
	"duckai": {
		"description": "Chat with an AI assistant",
		"guide": "{pn} <prompt>: chat with AI (reply to an answer to continue)\n{pn} model: choose a model\n{pn} reset: clear the conversation\nTip: append --model:<name> to pick a model for one message",
		"text": {
			"missing": "Please enter a prompt.",
			"notConfigured": "AI chat is not configured. Set externalApis.openAiApiKey, openAiBaseUrl, and openAiModel in config.json.",
			"failed": "The AI request failed. Please try again.",
			"reset": "Conversation cleared.",
			"chooseModel": "🤖 Choose a model:",
			"currentModel": "Current model: %1",
			"modelSet": "Model set to: %1",
			"modelNotFound": "Model \"%1\" not found. Use /gpt model to pick one.",
			"rateLimited": "⏳ The AI is rate-limited right now — please wait a moment and try again.",
			"thinkingLabel": "💭 *Thinking*"
		}
	},
	"patro": {
		"description": "Show today's Nepali calendar (Patro): BS/AD date, weekday, tithi and festival.",
		"guide": "{pn} — show today's Nepali Patro (a date argument is not supported yet).",
		"text": {
			"loading": "⏳ Loading today's Nepali Patro…",
			"failed": "❌ Could not load the Nepali calendar right now. Please try again later.",
			"rateLimited": "⚠️ Too many requests. Please wait a moment and try again.",
			"todayOnly": "📅 The Nepali Patro currently only shows today's date, so no date argument is needed — just run the command without one.",
			"title": "Nepali Patro — Today",
			"bsDate": "BS Date",
			"adDate": "AD Date",
			"weekday": "Weekday",
			"tithi": "Tithi",
			"event": "Festival / Event",
			"holiday": "Public holiday",
			"btnRefresh": "🔄 Refresh"
		}
	},
	"apiinfo": {
		"description": "Show hosted API health and route directory",
		"guide": "{pn}: show API health, uptime, memory and routes",
		"text": {
			"loading": "⏳ Checking the API...",
			"title": "🌐 API Info",
			"unknown": "unknown",
			"status": "Status: %1",
			"uptime": "Uptime: %1",
			"environment": "Environment: %1",
			"nodeVersion": "Node.js: %1",
			"memory": "Memory (MB): RSS %1 · Heap used %2 · Heap total %3",
			"cache": "Cache: %1 keys · hit rate %2",
			"healthFailed": "⚠️ Health check failed: %1",
			"version": "API version: %1",
			"routesTitle": "Routes (%1):",
			"routesUnavailable": "Routes unavailable: %1",
			"btnRefresh": "🔄 Refresh"
		}
	},
	"igdl": {
		"description": "Download Instagram video, reel or photo",
		"guide": "{pn} <instagram post/reel/photo url>: download the media\n   {pn} (reply to a message containing the link): download from the replied link",
		"text": {
			"loading": "⏳ Downloading your Instagram media, please wait...",
			"missingUrl": "⚠️ | Please provide an Instagram post/reel/photo link, or reply to a message containing one.",
			"noMedia": "⚠️ | No media could be extracted from that link. Make sure the post is public.",
			"failed": "❌ | Failed to download the Instagram media. Please try again later.",
			"rateLimited": "⚠️ | Too many requests right now. Please wait a moment and try again.",
			"linksTitle": "📥 | Download links:\n%1",
			"openSource": "🔗 Open on Instagram"
		}
	},
	"fbdl": {
		"description": "Download Facebook video or reel",
		"guide": "{pn} <facebook video/reel url>: download the video\n   {pn} (reply to a message containing the link): download from the replied link",
		"text": {
			"loading": "⏳ Downloading your Facebook video, please wait...",
			"missingUrl": "⚠️ | Please provide a Facebook video/reel link, or reply to a message containing one.",
			"noMedia": "⚠️ | No media could be extracted from that link. Make sure the post is public.",
			"failed": "❌ | Failed to download the Facebook video. Please try again later.",
			"rateLimited": "⚠️ | Too many requests right now. Please wait a moment and try again.",
			"linksTitle": "📥 | Download links:\n%1",
			"typeVideo": "🎬 Video",
			"typePhoto": "🖼️ Photo",
			"qualityLine": "Quality: %1",
			"downloadBtn": "⬇️ %1",
			"openSource": "🔗 Open on Facebook",
			"sentToast": "Sent!",
			"sendFailed": "Couldn't send this media.",
			"linkFallback": "⚠️ Couldn't upload the media. Direct link:\n%1"
		}
	},
	"tikdl": {
		"description": "Download a TikTok video without watermark, or a photo post",
		"guide": "{pn} <TikTok URL>: download video (no watermark) or photos\n   {pn}: reply to a message containing a TikTok link",
		"text": {
			"loading": "⏳ Fetching your TikTok media, please wait...",
			"missingUrl": "⚠️ Please give me a TikTok URL, or reply to a message containing one.\nExample: {pn} https://www.tiktok.com/@user/video/1234567890",
			"noMedia": "❌ No downloadable media was found in this TikTok link. Make sure the post is public.",
			"failed": "❌ Could not download this TikTok media.\n%1",
			"rateLimited": "⏳ Too many requests right now. Please wait a moment and try again.",
			"linksOnly": "Here is your download link(s):\n%1"
		}
	},
	"pindl": {
		"description": "Download an image or video from a Pinterest pin",
		"guide": "{pn} <Pinterest URL>: download image or video\n   {pn}: reply to a message containing a Pinterest link",
		"text": {
			"loading": "⏳ Fetching your Pinterest media, please wait...",
			"missingUrl": "⚠️ Please give me a Pinterest URL, or reply to a message containing one.\nExample: {pn} https://www.pinterest.com/pin/1234567890/",
			"noMedia": "❌ No downloadable media was found in this Pinterest link. Make sure the URL is correct.",
			"failed": "❌ Could not download this Pinterest media.\n%1",
			"rateLimited": "⏳ Too many requests right now. Please wait a moment and try again.",
			"linksOnly": "Here is your download link(s):\n%1",
			"typeVideo": "🎬 Video",
			"typePhoto": "🖼️ Photo",
			"qualityLine": "Quality: %1",
			"downloadBtn": "⬇️ %1",
			"openSource": "🔗 Open on Pinterest",
			"sentToast": "Sent!",
			"sendFailed": "Couldn't send this media.",
			"linkFallback": "⚠️ Couldn't upload the media. Direct link:\n%1"
		}
	},
	"spotifydl": {
		"description": "Download a Spotify track as audio",
		"guide": "{pn} <spotify_url>: download a Spotify track (or reply to a message containing the link)",
		"text": {
			"missingUrl": "⚠️ Please provide a Spotify track URL, or reply to a message containing one.\nUsage: {pn} <spotify_url>",
			"loading": "⏳ Downloading your Spotify track, please wait...",
			"caption": "🎵 %1",
			"artist": "👤 Artist: %1",
			"album": "💿 Album: %1",
			"duration": "⏱️ Duration: %1",
			"noMedia": "⚠️ No direct download link was found for this track.",
			"linkFallback": "⚠️ The file couldn't be sent directly (Telegram limit: 50 MB). Download it here:\n%1",
			"failed": "❌ Failed to download the track. %1",
			"unknownError": "Please try again later.",
			"rateLimited": "⚠️ Too many requests — please wait a moment and try again."
		}
	},
	"scdl": {
		"description": "Download a SoundCloud track as audio",
		"guide": "{pn} <soundcloud_url>: download a SoundCloud track (or reply to a message containing the link)",
		"text": {
			"missingUrl": "⚠️ Please provide a SoundCloud track URL, or reply to a message containing one.\nUsage: {pn} <soundcloud_url>",
			"loading": "⏳ Downloading your SoundCloud track, please wait...",
			"caption": "🎵 %1",
			"artist": "👤 Artist: %1",
			"duration": "⏱️ Duration: %1",
			"quality": "🎚️ Quality: %1",
			"noMedia": "⚠️ No direct download link was found for this track.",
			"linkFallback": "⚠️ The file couldn't be sent directly (Telegram limit: 50 MB). Download it here:\n%1",
			"failed": "❌ Failed to download the track. %1",
			"unknownError": "Please try again later.",
			"rateLimited": "⚠️ Too many requests — please wait a moment and try again.",
			"formats": "🎧 Formats: %1",
			"kbps320": "🔥 320 kbps available",
			"btnDownload": "⬇️ Download",
			"btnOpenSource": "🔗 Open on SoundCloud"
		}
	},
	"teradl": {
		"description": "Download a file from a TeraBox share link",
		"guide": "{pn} <terabox_url>: download a TeraBox file (or reply to a message containing the link)",
		"text": {
			"missingUrl": "⚠️ Please provide a TeraBox link, or reply to a message containing one.\nUsage: {pn} <terabox_url>",
			"loading": "⏳ Fetching your TeraBox file, please wait...",
			"caption": "📁 %1",
			"fileName": "📄 File: %1",
			"size": "💾 Size: %1",
			"duration": "⏱️ Duration: %1",
			"filesFound": "📁 %1\n\nTotal files: %2\n\n%3",
			"foldersCount": "📂 Folders: %1",
			"noMedia": "⚠️ No direct download link was found for this share.",
			"linkFallback": "⚠️ The file couldn't be sent directly (Telegram limit: 50 MB). Download it here:\n%1",
			"failed": "❌ Failed to fetch the TeraBox link. %1",
			"unknownError": "Please try again later.",
			"rateLimited": "⚠️ Too many requests — please wait a moment and try again.",
			"filePath": "📁 Path: %1",
			"typeLine": "🎞 Type: %1",
			"quality": "🎞 Quality: %1",
			"totalFilesLine": "📦 Total files: %1",
			"btnDownload": "⬇️ Download",
			"btnStream": "▶️ Stream",
			"btnOpenShare": "🌐 Open on TeraBox",
			"btnSendFile": "📤 Send file here",
			"sentToast": "Sent!",
			"sendFailed": "Couldn't send the file here.",
			"pageLine": "Page %1/%2",
			"btnSendAll": "📤 Send all here",
			"showingFiles": "Showing %1 of %2 files.",
			"btnZip": "🗜 Download ZIP"
		}
	},
	"ss": {
		"description": "Take a screenshot of a webpage",
		"guide": "{pn} <url>",
		"text": {
			"loading": "⏳ Taking screenshot…",
			"missingUrl": "⚠️ Please provide a URL.\n💡 Usage: {pn} <url>",
			"failed": "⚠️ An error occurred while taking the screenshot."
		}
	},
	"wiki": {
		"description": "Get information about a topic from Wikipedia",
		"guide": "{pn} <query>",
		"text": {
			"loading": "🔎 Searching Wikipedia…",
			"failed": "Couldn't find anything about \"%1\" on Wikipedia.",
			"chooseArticle": "Which one did you mean?",
			"wikiSource": "🔗 %1"
		}
	},
	"quiz": {
		"description": "Play a quiz game",
		"guide": "{pn} [category]",
		"text": {
			"failed": "Failed to load a quiz question. Please try again later.",
			"correctMsg": "🎉 Correct, %1! You earned %2 coins.",
			"wrongMsg": "❌ Wrong answer, try again!",
			"timeoutMsg": "⏰ Time's up! Correct answer: %1"
		}
	}
};
