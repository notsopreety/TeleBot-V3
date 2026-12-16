module.exports = {
	config: {
		name: "callad",
		aliases: ["calladmin", "tagadmin"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 0,
		category: "admin",
	},


	onStart: async function ({ args, message, event, threadsData, getLang }) {
		const thread = await threadsData.get(event.threadID);
		const admins = (thread.adminIDs || []).map(String).filter(id => id !== String(global.TeleBot.botID));
		if (!admins.length) return message.reply(getLang("noAdmin"));
		const names = admins.map(id => {
			const member = (thread.members || []).find(item => String(item.userID) === id);
			return member?.name || id;
		});
		const reason = args.join(" ").trim() || getLang("noReason");
		return message.reply({
			body: getLang("call", names.join(", "), reason),
			mentions: admins.map((id, index) => ({ id, tag: names[index], name: names[index] }))
		});
	}
};
