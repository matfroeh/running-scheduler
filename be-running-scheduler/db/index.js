import { openDatabase } from "./openDatabase.js";

export const db = openDatabase(
  process.env.DATABASE_PATH ?? "./data/running-scheduler.db"
);
