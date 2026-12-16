module.exports = {
	config: {
		name: "autoUpdateThreadInfo",
		version: "1.4",
		author: "TeleBot-V3",
		category: "events"
	},

	onStart: async ({ threadsData, event }) => {
		const types = ["log:subscribe", "log:unsubscribe", "log:thread-admins", "log:thread-name", "log:thread-image", "log:group-created"];
		if (!types.includes(event.logMessageType)) return;
		return async function () {
			const { threadID } = event;
			try {
				if (event.logMessageType == "log:thread-name" && event.logMessageData?.name) {
					await threadsData.set(threadID, event.logMessageData.name, "threadName");
					return;
				}
				if (event.logMessageType == "log:thread-image") {
					const photo = event.rawMessage?.new_chat_photo?.at(-1);
					if (photo?.file_id) await threadsData.set(threadID, photo.file_id, "imageSrc");
					return;
				}
				await threadsData.refreshInfo(threadID);
			}
			catch { }
		};
	}
};
