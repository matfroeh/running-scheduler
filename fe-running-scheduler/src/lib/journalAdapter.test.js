import assert from "node:assert/strict";
import { test } from "node:test";
import {
  toCalendars, toEquipmentItem, toEquipmentPayload, toJournalPayload,
  toRunPayload, toUploadedRunPayload, toWorkoutPayload,
} from "./journalAdapter.js";

const run = {
  id: "r1", localDate: "2025-03-30", title: "Long", type: "Long Run", notes: "ok",
  distance: 21100, duration: 7000, totalTime: 7100, pace: 332, heartRate: 150, effort: 7,
  equipment: [{ id: "e1", name: "Shoe" }], timeSeries: [0, 1], paceSeries: [5.5, 5.6],
};
const journal = {
  id: "j1", title: "Block", startDate: "2025-03-24", endDate: "2025-04-06", runs: [run],
  workouts: [{ id: "w1", date: "2025-03-31", type: "Easy Run", distance: 8000, description: null }],
};

test("places entries on the right day across the change to summer time", () => {
  const { schedule, runs } = toCalendars(journal);
  assert.equal(runs._id, "j1");
  assert.equal(runs.meta.weeks, 2);
  assert.deepEqual(Object.keys(runs.weeks), ["week1", "week2"]);
  assert.deepEqual(Object.keys(runs.weeks.week1.days), ["day1", "day2", "day3", "day4", "day5", "day6", "day0"]);
  assert.equal(runs.weeks.week1.days.day0.runs[0]._id, "r1");
  assert.deepEqual(runs.weeks.week2.days.day1, { date: "2025-03-31", runs: [] });
  assert.equal(schedule.weeks.week2.days.day1.distance, 8);
  assert.equal(schedule.weeks.week2.days.day0.date, "2025-04-06");
});

test("editable values survive the way to the components and back", () => {
  const { schedule, runs } = toCalendars(journal);
  const { title, type, notes, distance, heartRate, effort } = run;
  assert.deepEqual(toRunPayload(runs.weeks.week1.days.day0.runs[0]), { title, type, notes, distance, heartRate, effort });
  assert.deepEqual(toWorkoutPayload(schedule.weeks.week2.days.day1), { type: "Easy Run", description: null, distance: 8000 });
});

test("a day can have several runs, sorted by start time", () => {
  const at = (id, startedAt) => ({ ...run, id, startedAt });
  const { runs } = toCalendars({
    ...journal,
    runs: [at("manual", null), at("evening", "2025-03-30T17:00:00.000Z"), at("morning", "2025-03-30T06:00:00.000Z")],
  });
  assert.deepEqual(runs.weeks.week1.days.day0.runs.map((r) => r._id), ["morning", "evening", "manual"]);
});

test("accepts values from input fields", () => {
  const payload = toRunPayload({ name: "R", distance: "8.01", avg_hr: "", effort: "6" });
  assert.deepEqual([payload.distance, payload.heartRate, payload.effort], [8010, null, 6]);
});

test("converts uploaded runs", () => {
  const payload = toUploadedRunPayload({
    name: "Run", date: "2025-03-30T08:00:00.000Z", distance: "10.00", duration: 3000.6, totalTime: 3100,
    tempo: "5.00", avg_hr: null, timeArray: ["0.0", "1.5"], velocityArray: ["5.10", 0],
  });
  assert.deepEqual([payload.localDate, payload.distance, payload.duration, payload.pace], ["2025-03-30", 10000, 3001, 300]);
  assert.deepEqual(payload.paceSeries, [5.1, 0]);
});

test("converts a new schedule", () => {
  const day = (d) => new Date(2025, 2, d);
  const payload = toJournalPayload({
    meta: { title: "New", startDate: day(24), endDate: day(30) },
    weeks: { week1: { days: { day1: { date: day(24), type: "Easy Run", distance: 5 }, day0: { date: day(30), type: "Rest Day" } } } },
  });
  assert.equal(payload.endDate, "2025-03-30");
  assert.deepEqual(payload.workouts[1], { date: "2025-03-30", type: "Rest Day", description: null, distance: null });
});

test("equipment totals are only sent when changed", () => {
  const item = toEquipmentItem({ id: "e", name: "S", type: "Shoes", status: "active", distance: 123456, duration: 5000, imageId: null });
  assert.deepEqual([item.distance, item.time], [123.46, 1.39]);
  assert.equal("distance" in toEquipmentPayload(item, item), false);
  assert.equal(toEquipmentPayload({ ...item, distance: "200" }, item).distance, 200000);
});
