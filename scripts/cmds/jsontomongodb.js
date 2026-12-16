module.exports = {
	config: {
		name: "jsontomongodb",
		aliases: ["jsontomongo", "json2mongo"],
		version: "1.0",
		author: "TeleBot-V3",
		countDown: 5,
		role: 2,
		category: "owner",
	},


	onStart: async function ({ message, usersData, threadsData, globalData, dashBoardData, getLang }) {
		const loadAll = async (controller, fallback) => {
			try {
				if (controller?.getAll) {
					const data = await controller.getAll();
					if (Array.isArray(data)) return data;
				}
			}
			catch { }
			return Array.isArray(fallback) ? fallback : [];
		};

		try {
			try {
				await global.db.database?.flush?.();
			}
			catch { }

			const dump = {
				users: await loadAll(usersData, global.db.allUserData),
				threads: await loadAll(threadsData, global.db.allThreadData),
				global: await loadAll(globalData, global.db.allGlobalData),
				dashboard: await loadAll(dashBoardData, global.db.allDashBoardData)
			};

			const filename = `telebot-mongodb-dump-${Date.now()}.json`;
			const currentType = global.TeleBot?.config?.database?.type || global.db.database?.type || "json";
			await message.reply({
				body: getLang("success", dump.users.length, dump.threads.length, dump.global.length, dump.dashboard.length, currentType),
				attachment: { type: "document", buffer: Buffer.from(JSON.stringify(dump, null, 2), "utf-8"), filename }
			});
			return undefined;
		}
		catch (error) {
			return message.reply(getLang("error", error.message || error));
		}
	}
};
