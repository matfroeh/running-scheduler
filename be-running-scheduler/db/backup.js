// Safe copy of the database, also while the app is running: npm run db:backup [target file]
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";

const source = process.env.DATABASE_PATH ?? "./data/running-scheduler.db";
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
const target =
  process.argv[2] ?? `${dirname(source)}/backups/running-scheduler-${stamp}.db`;

mkdirSync(dirname(target), { recursive: true });
const client = new Database(source, { fileMustExist: true });
await client.backup(target);
client.close();
console.log(`Backup written to ${target}`);
