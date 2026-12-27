// Creates a new SQLite database from ./dump: node import.js [target file]
import { existsSync, renameSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openDatabase } from "../../db/openDatabase.js";
import { importRows } from "./importRows.js";
import { readDump } from "./readDump.js";
import { transform } from "./transform.js";
import { verify } from "./verify.js";

const target = process.argv[2] ?? fileURLToPath(new URL("./dump/running-scheduler.db", import.meta.url));
if (existsSync(target)) {
  console.error(`${target} already exists. Move or delete it first.`);
  process.exit(1);
}
const dump = readDump();
if (!dump.users.length) {
  console.error("No users found in ./dump. Run the export first.");
  process.exit(1);
}

// The final name only appears after a successful verification
const temporary = `${target}.tmp`;
const cleanUp = () => ["", "-wal", "-shm"].forEach((end) => rmSync(temporary + end, { force: true }));
cleanUp();
const { rows, skipped } = transform(dump);
const db = openDatabase(temporary);
importRows(db, rows);
const { problems, summary } = verify(db, dump, rows);
db.$client.pragma("wal_checkpoint(TRUNCATE)");
db.$client.close();

console.log("Imported", summary);
if (skipped.length) console.log("Skipped", skipped);
if (problems.length) {
  console.error("Verification failed:\n" + problems.join("\n"));
  cleanUp();
  process.exit(1);
}
renameSync(temporary, target);
console.log(`Verification passed. Database: ${target}`);
