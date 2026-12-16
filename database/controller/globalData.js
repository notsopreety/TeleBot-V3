const createKeyStore = require("./keyStore.js");

module.exports = function (database) {
	return createKeyStore(database, "global", "allGlobalData");
};
