const MAX_CHUNK = 3000;

function memberName(member) {
	return String(member?.name || member?.userID || "").trim();
}

function buildChunks(text, people) {
	// people: [{ id, name }] — each name is attached as a text_mention.
	const chunks = [];
	let names = [];
	let length = text.length + 2;
	const flush = () => {
		if (!names.length) return;
		chunks.push({
			body: `${text}\n${names.map(person => person.name).join(", ")}`,
			mentions: names.map(person => ({ id: person.id, tag: person.name, name: person.name }))
		});
		names = [];
		length = text.length + 2;
	};
	for (const person of people) {
		if (names.length && length + person.name.length + 2 > MAX_CHUNK) flush();
		names.push(person);
		length += person.name.length + 2;
	}
	flush();
	return chunks;
}

module.exports = {
	config: {
		name: "all",
		aliases: ["tagall", "mentionall", "everyone"],
		version: "2.0",
		author: "TeleBot-V3",
		countDown: 3,
		role: 1,
		category: "admin",
	},

	onStart: async function ({ message, event, args, threadsData, getLang }) {
		const thread = await threadsData.get(event.threadID);
		const botID = String(global.TeleBot.botID);
		const members = (thread.members || []).filter(member => member.inGroup !== false && String(member.userID) !== botID);

		const adminMode = ["admin", "admins"].includes(String(args[0] || "").toLowerCase());
		const textArgs = adminMode ? args.slice(1) : args;
		const text = textArgs.join(" ").trim() || getLang("attentionPlease");

		if (adminMode) {
			const adminIDs = (thread.adminIDs || []).map(String).filter(id => id !== botID);
			if (!adminIDs.length) return message.reply(getLang("noAdmins"));
			const people = adminIDs
				.map(id => ({ id, name: memberName(members.find(member => String(member.userID) === id) || { name: id, userID: id }) }))
				.filter(person => person.name);
			if (!people.length) return message.reply(getLang("noAdmins"));
			for (const chunk of buildChunks(text, people))
				await message.reply(chunk);
			return undefined;
		}

		const people = members
			.map(member => ({ id: member.userID, name: memberName(member) }))
			.filter(person => person.name);
		if (!people.length) return message.reply(getLang("noMembers"));
		for (const chunk of buildChunks(text, people))
			await message.reply(chunk);
		return undefined;
	}
};
