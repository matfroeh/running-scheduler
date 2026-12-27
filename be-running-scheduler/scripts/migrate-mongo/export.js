// Read-only export of every collection of the old MongoDB database to ./dump.
// The dump contains emails and password hashes: it is excluded from git and Docker.
import { mkdir, writeFile } from "node:fs/promises";
import { MongoClient, BSON } from "mongodb";

const dumpDir = new URL("./dump/", import.meta.url);
const client = new MongoClient(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 15000,
  readPreference: "primaryPreferred",
});

try {
  const db = client.db("runningApp");
  await mkdir(dumpDir, { recursive: true, mode: 0o700 });
  const collections = await db.listCollections().toArray();
  await Promise.all(
    collections.map(async ({ name }) => {
      const docs = await db.collection(name).find().toArray();
      // Canonical EJSON keeps ObjectIds, dates and binary data intact
      await writeFile(
        new URL(`${name}.json`, dumpDir),
        BSON.EJSON.stringify(docs, { relaxed: false }),
        { mode: 0o600 }
      );
      console.log(`${name}: ${docs.length}`);
    })
  );
} finally {
  await client.close();
}
