// Reports the shape and oddities of the dump without printing personal data.
import { readDump } from "./readDump.js";

const { users, schedules, runs, equipment, images } = readDump();
const id = (v) => String(v);
const count = (map, key) => (map[key] = (map[key] ?? 0) + 1);
const userNo = new Map(users.map((u, i) => [id(u._id), `user${i + 1}`]));
const DAY = 86400000;
const OFFSETS = { day1: 0, day2: 1, day3: 2, day4: 3, day5: 4, day6: 5, day0: 6 };

console.log("counts", { users: users.length, schedules: schedules.length, runs: runs.length, equipment: equipment.length, images: images.length });
for (const u of users) {
  const own = (list, key) => list.filter((d) => id(d[key]) === id(u._id)).length;
  console.log(userNo.get(id(u._id)), u.role, {
    schedules: own(schedules, "user"), runs: own(runs, "user"),
    equipment: own(equipment, "owner"), listed: (u.equipmentList ?? []).length,
    images: own(images, "userId"), profilePicture: !!u.profilePicture,
  });
}

const scheduleIds = new Set(schedules.map((d) => id(d._id)));
const runIds = new Set(runs.map((d) => id(d._id)));
console.log("schedules without runs", schedules.filter((d) => !runIds.has(id(d._id))).length);
console.log("runs without schedule", runs.filter((d) => !scheduleIds.has(id(d._id))).length);
const orphans = (list, key) => list.filter((d) => !userNo.has(id(d[key]))).length;
console.log("documents of missing users", { schedules: orphans(schedules, "user"), runs: orphans(runs, "user"), equipment: orphans(equipment, "owner"), images: orphans(images, "userId") });

for (const [label, docs] of [["schedules", schedules], ["runs", runs]]) {
  const r = { startWeekday: {}, startUtcHour: {}, dayKeys: {}, weekCount: {}, slotShiftHours: {}, fields: {}, types: {}, entriesWithData: 0, placeholders: 0, dataWithoutDistance: 0, outsideBlock: 0 };
  for (const d of docs) {
    const start = d.meta.startDate;
    count(r.startWeekday, start.getUTCDay());
    count(r.startUtcHour, start.getUTCHours());
    const base = Math.round(start / DAY) * DAY;
    count(r.weekCount, Object.keys(d.weeks).length === Number(d.meta.weeks) ? "matches meta" : "differs from meta");
    for (const [wk, week] of Object.entries(d.weeks)) {
      for (const [dk, day] of Object.entries(week.days ?? {})) {
        count(r.dayKeys, dk);
        const slot = base + ((Number(wk.slice(4)) - 1) * 7 + OFFSETS[dk]) * DAY;
        const keys = Object.keys(day).filter((k) => !["_id", "date"].includes(k) && day[k] !== null && day[k] !== undefined && day[k] !== "" && !(Array.isArray(day[k]) && !day[k].length));
        if (!keys.length) r.placeholders++;
        else {
          r.entriesWithData++;
          if (!(day.distance > 0)) r.dataWithoutDistance++;
        }
        const shift = Math.floor((day.date - slot) / 3600000);
        count(r.slotShiftHours, keys.length && label === "runs" ? (shift >= 0 && shift < 24 ? "run within slot day" : `run ${shift}h`) : `${shift}h`);
        for (const k of keys) {
          const t = Array.isArray(day[k]) ? `array<${typeof day[k][0]}>` : typeof day[k];
          count(r.fields, `${k}:${t}`);
        }
        if (day.type) count(r.types, day.type);
      }
    }
  }
  console.log(label, JSON.stringify(r, null, 1));
}

const pair = new Map(schedules.map((d) => [id(d._id), d]));
let metaDiff = 0, structureDiff = 0;
for (const r of runs) {
  const s = pair.get(id(r._id));
  if (!s) continue;
  if (s.meta.title !== r.meta.title || +s.meta.startDate !== +r.meta.startDate || +s.meta.endDate !== +r.meta.endDate || id(s.user) !== id(r.user)) metaDiff++;
  if (Object.keys(s.weeks).join() !== Object.keys(r.weeks).join()) structureDiff++;
}
console.log("pairs with different", { metaDiff, structureDiff });

const names = {};
for (const e of equipment) count(names, `${id(e.owner)}|${e.name}`);
console.log("duplicate equipment names per user", Object.values(names).filter((n) => n > 1).length);
console.log("equipment status", equipment.map((e) => e.status).reduce((m, s) => (count(m, s), m), {}));
const used = {};
for (const d of runs) for (const w of Object.values(d.weeks)) for (const day of Object.values(w.days ?? {})) if (day.equipment) {
  const key = `${id(d.user)}|${day.equipment}`;
  count(used, `${userNo.get(id(d.user)) ?? "missing user"}: ${names[key] ? "known" : `unknown name #${[...new Set([key])].length}`}`);
}
console.log("runs by equipment match", used);
const listed = new Set(users.flatMap((u) => (u.equipmentList ?? []).map(id)));
console.log("equipment not in a user's list", equipment.filter((e) => !listed.has(id(e._id))).length);
console.log("listed equipment that no longer exists", [...listed].filter((x) => !equipment.some((e) => id(e._id) === x)).length);
const imageIds = new Set(images.map((i) => id(i._id)));
const refs = [...users.map((u) => u.profilePicture), ...equipment.map((e) => e.image)].filter(Boolean).map(id);
console.log("image references broken", refs.filter((x) => !imageIds.has(x)).length, "unreferenced images", images.filter((i) => !refs.includes(id(i._id))).length);
