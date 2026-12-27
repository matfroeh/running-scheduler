import assert from "node:assert/strict";
import { test } from "node:test";
import { Binary, ObjectId } from "mongodb";
import { openDatabase } from "../../db/openDatabase.js";
import { importRows } from "./importRows.js";
import { transform } from "./transform.js";
import { verify } from "./verify.js";

const sample = () => {
  const user = { _id: new ObjectId(), userName: "A", email: "a@example.com", password: "hash", role: "user" };
  const image = { _id: new ObjectId(), userId: user._id, name: "p", img: { data: new Binary(Buffer.from([0xff, 0xd8, 1])), contentType: "image/png" } };
  user.profilePicture = image._id;
  const shoe = { _id: new ObjectId(), owner: user._id, name: "Shoe", type: "Shoes", distance: 100.5, time: 10, status: "inactive", inUseSince: new Date("2025-01-01") };
  const _id = new ObjectId();
  // Monday 24 March 2025; summer time starts on Sunday 30 March
  const meta = { title: "Block", startDate: new Date("2025-03-24T00:00:00Z"), endDate: new Date("2025-04-05T23:00:00Z"), weeks: 2 };
  const schedule = { _id, user: user._id, meta, weeks: {
    week1: { days: { day1: { date: new Date("2025-03-24T00:00:00Z"), type: "Easy Run", distance: 8 }, day0: { date: new Date("2025-03-29T23:00:00Z"), type: "Rest Day" } } },
    week2: { days: { day1: { date: new Date("2025-03-30T23:00:00Z") } } },
  } };
  const log = { _id, user: user._id, meta, weeks: {
    week1: { days: {
      day1: { date: new Date("2025-03-24T17:00:00Z"), name: "Evening", distance: "8.01", duration: 2700.4, totalTime: 2800, tempo: "5.62", avg_hr: 150, effort: "6", equipment: "Shoe", timeArray: [0, 1], velocityArray: [5.5, 5.6] },
      day2: { _id: new ObjectId(), date: new Date("2025-03-25T00:00:00Z"), timeArray: [], comments: "" },
    } },
    week2: { days: { day1: { date: new Date("2025-03-30T23:00:00Z"), name: "Manual", distance: 5, equipment: "Old shoe" } } },
  } };
  return { users: [user], images: [image], equipment: [shoe], schedules: [schedule], runs: [log] };
};
const run = (dump) => {
  const db = openDatabase(":memory:");
  const { rows, skipped } = transform(dump);
  importRows(db, rows);
  return { db, rows, skipped, ...verify(db, dump, rows) };
};

test("converts units, days and placeholders", () => {
  const { rows, problems } = run(sample());
  assert.deepEqual(problems, []);
  assert.equal(rows.journals[0].endDate, "2025-04-06");
  assert.deepEqual(rows.workouts.map((w) => [w.date, w.distance]), [["2025-03-24", 8000], ["2025-03-30", null]]);
  assert.equal(rows.runs.length, 2);
  const [evening, manual] = rows.runs;
  assert.deepEqual([evening.distance, evening.duration, evening.pace, evening.effort], [8010, 2700, 337, 6]);
  assert.equal(evening.startedAt.toISOString(), "2025-03-24T17:00:00.000Z");
  assert.equal(manual.localDate, "2025-03-31");
  assert.equal(manual.startedAt, null);
  assert.equal(rows.images[0].contentType, "image/jpeg");
  assert.equal(rows.users[0].profileImageId, rows.images[0].id);
});

test("keeps equipment totals and restores deleted equipment as hidden", () => {
  const { rows } = run(sample());
  const [shoe, old] = rows.equipment;
  assert.equal(shoe.status, "retired");
  assert.equal(shoe.baseDistance, 100500 - 8010);
  assert.equal(old.name, "Old shoe");
  assert.ok(old.deletedAt);
});

test("uploaded runs get the day of their start time", () => {
  const dump = sample();
  // Was started on Monday 31 March, but stored on Tuesday
  dump.runs[0].weeks.week2.days.day2 = { date: new Date("2025-03-31T06:00:00Z"), name: "Shifted", distance: 9, totalTime: 3000 };
  const { rows, problems } = run(dump);
  assert.deepEqual(problems, []);
  assert.equal(rows.runs.find((r) => r.title === "Shifted").localDate, "2025-03-31");
});

test("links runs to renamed equipment", () => {
  const dump = sample();
  dump.equipment[0].name = "Cloud X 4";
  dump.runs[0].weeks.week1.days.day1.equipment = "Cloud X4";
  const { rows, problems } = run(dump);
  assert.deepEqual(problems, []);
  assert.equal(rows.links[0].equipmentId, rows.equipment[0].id);
});

test("reports documents without a user", () => {
  const dump = sample();
  dump.equipment.push({ ...dump.equipment[0], _id: new ObjectId(), owner: new ObjectId() });
  const { skipped, problems } = run(dump);
  assert.equal(skipped.length, 1);
  assert.deepEqual(problems, []);
});

test("verification detects changed data", () => {
  const dump = sample();
  const { db, rows } = run(dump);
  db.$client.exec("update runs set distance = distance + 100");
  const { problems } = verify(db, dump, rows);
  assert.ok(problems.some((p) => p.includes("distance")));
  assert.ok(problems.includes("equipment totals differ"));
});
