const fs = require("fs");

const LOG_DIR = "/logs";
const LOG_FILE = `${LOG_DIR}/app.log`;

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const CURRENT_LEVEL = LEVELS[
    (process.env.LOG_LEVEL || "info").toLowerCase()
] ?? LEVELS.info;

/**
 * Structured JSON logger.
 *
 * @param {object} entry     - Log payload (arbitrary fields).
 * @param {string} [level]   - Log level override (debug | info | warn | error).
 */
function log(entry, level) {

    const lvl = (level || entry.level || "info").toLowerCase();

    // Skip messages below the configured threshold
    if ((LEVELS[lvl] ?? LEVELS.info) < CURRENT_LEVEL) return;

    const record = {
        timestamp: new Date().toISOString(),
        level: lvl.toUpperCase(),
        ...entry,
    };

    // Remove the duplicate `level` key if the caller passed it inside entry
    delete record.level;
    record.level = lvl.toUpperCase();

    const message = JSON.stringify(record);

    // stdout — captured by Docker log driver
    console.log(message);

    // Persist to shared volume
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });
        fs.appendFileSync(LOG_FILE, message + "\n");
    } catch (err) {
        console.error("Failed to write log:", err.message);
    }
}

module.exports = log;
