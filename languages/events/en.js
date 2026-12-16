// Central event language config (Goat-Bot-V2 style).
// All event texts live here; per-event `langs` in event files
// (if any) take priority. Restart the bot after editing.
module.exports = {
	"checkwarn": {
		"text": {
			"warn": "Member %1 has reached the warning limit and was banned from this chat.\n- Name: %1\n- ID: %2\n- To unban, use \"%3warn unban <id>\"",
			"needPermission": "The bot needs administrator rights to remove banned members."
		}
	},
	"leave": {
		"text": {
			"session1": "morning",
			"session2": "noon",
			"session3": "afternoon",
			"session4": "evening",
			"leaveType1": "left",
			"leaveType2": "was removed from",
			"defaultLeaveMessage": "{userName} {type} the group"
		}
	},
	"logsbot": {
		"text": {
			"title": "====== Bot logs ======",
			"added": "\n✅\nEvent: bot was added to a new group\n- Added by: %1",
			"kicked": "\n❌\nEvent: bot was removed from a group\n- Removed by: %1",
			"footer": "\n- User ID: %1\n- Group: %2\n- Group ID: %3\n- Time: %4"
		}
	},
	"welcome": {
		"text": {
			"session1": "morning",
			"session2": "noon",
			"session3": "afternoon",
			"session4": "evening",
			"welcomeMessage": "Thank you for adding me to this group!\nBot prefix: %1\nType %1help to see all commands.",
			"multiple1": "you",
			"multiple2": "you guys",
			"defaultWelcomeMessage": "Hello {userName}.\nWelcome {multiple} to the group: {boxName}\nHave a nice {session} 😊"
		}
	}
};
