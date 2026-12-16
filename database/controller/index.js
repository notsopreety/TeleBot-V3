const log = require("../../logger/log.js");
const { connectDB } = require("../connectDB.js");

module.exports = async function (api) {
	const database = await connectDB();
	global.db.database = database;

	global.db.allUserData = await database.load("users");
	global.db.allThreadData = await database.load("threads");
	global.db.allGlobalData = await database.load("global");
	global.db.allDashBoardData = await database.load("dashboard");

	const usersData = require("./usersData.js")(database, api);
	const threadsData = require("./threadsData.js")(database, api);
	const globalData = require("./globalData.js")(database);
	const dashBoardData = require("./dashBoardData.js")(database);

	global.db.usersData = usersData;
	global.db.threadsData = threadsData;
	global.db.globalData = globalData;
	global.db.dashBoardData = dashBoardData;

	log.success(
		"DATABASE",
		`Loaded ${global.db.allThreadData.filter(thread => thread.isGroup).length} groups and ${global.db.allUserData.length} users`
	);

	return {
		database,
		usersData,
		threadsData,
		globalData,
		dashBoardData,
		// Legacy handles kept for ported scripts
		userModel: null,
		threadModel: null,
		dashBoardModel: null,
		globalModel: null,
		sequelize: null
	};
};
