// Compares the SQLite database with the dump. Reads the totals from both sides separately.
import { filledDays, number, slotDay } from "./transform.js";

const sum = (list, pick) => list.reduce((total, item) => total + (number(pick(item)) ?? 0), 0);

export const verify = (db, dump, rows) => {
  const problems = [];
  const all = (query, ...params) => db.$client.prepare(query).all(...params);
  const get = (query, ...params) => db.$client.prepare(query).get(...params);
  // Every value is rounded to whole metres or seconds, so sums can differ by half a unit each
  const compare = (label, expected, actual, tolerance = 0) => {
    if (Math.abs(expected - actual) > tolerance + 1e-6)
      problems.push(`${label}: expected ${expected}, found ${actual}`);
  };
  const userKeys = new Set(dump.users.map((user) => String(user._id)));
  const known = (owner) => userKeys.has(String(owner));

  compare("users", dump.users.length, get("select count(*) n from users").n);
  for (const user of dump.users) {
    const row = get("select * from users where email = ?", user.email);
    if (row?.password_hash !== user.password || row?.name !== user.userName)
      problems.push(`user ${user._id}: account data differs`);
  }
  compare("images", dump.images.filter((image) => known(image.userId)).length, get("select count(*) n from images").n);
  compare("empty images", 0, get("select count(*) n from images where length(data) = 0").n);

  const byId = (list) => new Map(list.filter((doc) => known(doc.user)).map((doc) => [String(doc._id), doc]));
  const schedules = byId(dump.schedules);
  const logs = byId(dump.runs);
  compare("journals", new Set([...schedules.keys(), ...logs.keys()]).size, get("select count(*) n from journals").n);

  let checkedRuns = 0;
  let checkedWorkouts = 0;
  for (const { id, legacyId } of rows.journals) {
    const workouts = filledDays(schedules.get(legacyId));
    const w = get("select count(*) n, coalesce(sum(distance), 0) distance from scheduled_workouts where journal_id = ?", id);
    compare(`block ${legacyId} workouts`, workouts.length, w.n);
    compare(`block ${legacyId} planned distance`, sum(workouts, (d) => d.entry.distance) * 1000, w.distance, workouts.length / 2);
    checkedWorkouts += workouts.length;

    const log = logs.get(legacyId);
    const runs = filledDays(log);
    const r = get("select count(*) n, coalesce(sum(distance), 0) distance, coalesce(sum(duration), 0) duration from runs where journal_id = ?", id);
    compare(`block ${legacyId} runs`, runs.length, r.n);
    compare(`block ${legacyId} distance`, sum(runs, (d) => d.entry.distance) * 1000, r.distance, runs.length / 2);
    compare(`block ${legacyId} duration`, sum(runs, (d) => d.entry.duration), r.duration, runs.length / 2);
    const days = all("select local_date from runs where journal_id = ? order by local_date", id).map((x) => x.local_date).join();
    if (days !== runs.map((d) => slotDay(log.meta.startDate, d.week, d.day)).sort().join())
      problems.push(`block ${legacyId}: runs are on different days`);
    checkedRuns += runs.length;
  }
  compare("runs in total", checkedRuns, get("select count(*) n from runs").n);
  compare("workouts in total", checkedWorkouts, get("select count(*) n from scheduled_workouts").n);

  const totals = all(`select e.name, u.email, e.base_distance + coalesce(sum(r.distance), 0) distance,
      e.base_duration + coalesce(sum(r.duration), 0) duration
    from equipment e join users u on u.id = e.user_id
    left join runs_equipment_mapping m on m.equipment_id = e.id left join runs r on r.id = m.run_id
    where e.deleted_at is null group by e.id`);
  const emails = new Map(dump.users.map((user) => [String(user._id), user.email]));
  const line = (email, name, distance, duration) => [email, name, Math.round(distance), Math.round(duration)].join("|");
  const expected = dump.equipment.filter((item) => known(item.owner))
    .map((item) => line(emails.get(String(item.owner)), item.name, (number(item.distance) ?? 0) * 1000, (number(item.time) ?? 0) * 3600)).sort();
  const actual = totals.map((t) => line(t.email, t.name, t.distance, t.duration)).sort();
  if (expected.join("\n") !== actual.join("\n")) problems.push("equipment totals differ");

  const usedEquipment = [...logs.values()].flatMap(filledDays).filter((d) => d.entry.equipment).length;
  compare("runs with equipment", usedEquipment, get("select count(*) n from runs_equipment_mapping").n);
  if (all("pragma foreign_key_check").length) problems.push("broken references");

  return {
    problems,
    summary: { users: dump.users.length, journals: rows.journals.length, runs: checkedRuns, workouts: checkedWorkouts, equipment: actual.length, deletedEquipment: rows.equipment.length - actual.length, images: rows.images.length },
  };
};
