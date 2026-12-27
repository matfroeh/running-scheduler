import { existsSync, readFileSync } from "node:fs";
import { BSON } from "mongodb";

const read = (dir, name) => {
  const file = new URL(`${name}.json`, dir);
  return existsSync(file)
    ? BSON.EJSON.parse(readFileSync(file, "utf8"), { relaxed: true })
    : [];
};

export const readDump = (dir = new URL("./dump/", import.meta.url)) => ({
  users: read(dir, "users"),
  schedules: read(dir, "schedules"),
  runs: read(dir, "runs"),
  equipment: read(dir, "equipment"),
  images: read(dir, "images"),
});
