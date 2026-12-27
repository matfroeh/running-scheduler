// Converts the dump of the old MongoDB collections to rows of the new schema.
import { uuidv7 } from "../../utils/uuid.js";

const DAY_MS = 86400000;
const DAY_OFFSETS = { day1: 0, day2: 1, day3: 2, day4: 3, day5: 4, day6: 5, day0: 6 };

const key = (id) => String(id);
export const isEmpty = (value) =>
  value === undefined || value === null || value === "" ||
  (Array.isArray(value) && value.length === 0);
const text = (value) => (isEmpty(value) ? null : String(value));
export const number = (value) => {
  if (isEmpty(value)) return null;
  const result = Number(value);
  if (!Number.isFinite(result)) throw new Error(`Not a number: ${value}`);
  return result;
};
export const scaled = (value, factor = 1) => {
  const result = number(value);
  return result === null ? null : Math.round(result * factor);
};
const numbers = (list) => (isEmpty(list) ? null : list.map(Number));
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

// Start and end were stored as (nearly) UTC midnight. Around the change to summer
// time they are off by one hour, so they are rounded to the nearest midnight.
const roundToDay = (date) => Math.round(date.getTime() / DAY_MS) * DAY_MS;

// The calendar day follows from the position in the block, not from the stored
// timestamp, which can be on the wrong UTC day.
export const slotDay = (startDate, week, day) => {
  const weekNumber = Number(/^week(\d+)$/.exec(week)?.[1]);
  const offset = DAY_OFFSETS[day];
  if (!weekNumber || offset === undefined)
    throw new Error(`Unknown calendar position ${week}/${day}`);
  return isoDay(roundToDay(startDate) + ((weekNumber - 1) * 7 + offset) * DAY_MS);
};

// Uploaded runs have a real start time, which decides the day. The old app put some
// of them one day too late in blocks crossing the change to summer time.
const TIME_ZONE = "Europe/Berlin";
export const runDay = (log, { week, day, entry }) =>
  isEmpty(entry.totalTime)
    ? slotDay(log.meta.startDate, week, day)
    : entry.date.toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });

// Names on runs that no longer match because the equipment was renamed
const RENAMED_EQUIPMENT = { "Cloud X4": "Cloud X 4" };

// Lists the days with content. Days with only a date are placeholders.
export const filledDays = (calendar) =>
  Object.entries(calendar?.weeks ?? {}).flatMap(([week, { days }]) =>
    Object.entries(days ?? {})
      .filter(([, entry]) =>
        Object.entries(entry).some(
          ([name, value]) => name !== "_id" && name !== "date" && !isEmpty(value)
        )
      )
      .map(([day, entry]) => ({ week, day, entry }))
  );

const imageBuffer = ({ img }) => {
  const data = img?.data;
  return Buffer.from(typeof data?.value === "function" ? data.value() : data ?? []);
};

export const transform = ({ users, schedules, runs, equipment, images }) => {
  const rows = { users: [], images: [], journals: [], runs: [], workouts: [], equipment: [], links: [] };
  const skipped = [];
  const userIds = new Map(users.map((user) => [key(user._id), uuidv7()]));
  const ownerOf = (collection, doc, owner) => {
    const id = userIds.get(key(owner));
    if (!id) skipped.push({ collection, id: key(doc._id), reason: "user does not exist" });
    return id;
  };
  const created = (doc) => {
    const createdAt = doc.createdAt ?? doc._id.getTimestamp();
    return { createdAt, updatedAt: doc.updatedAt ?? createdAt };
  };

  const imageIds = new Map();
  for (const image of images) {
    const userId = ownerOf("images", image, image.userId);
    if (!userId) continue;
    const id = uuidv7();
    const data = imageBuffer(image);
    imageIds.set(key(image._id), { id, userId });
    rows.images.push({
      id, userId, name: text(image.name), data,
      // Uploads were converted to jpeg but kept their original content type
      contentType: data[0] === 0xff && data[1] === 0xd8 ? "image/jpeg" : image.img?.contentType ?? "image/jpeg",
      ...created(image),
    });
  }
  const imageOf = (userId, ref) => {
    const image = ref && imageIds.get(key(ref));
    return image?.userId === userId ? image.id : null;
  };

  for (const user of users) {
    const id = userIds.get(key(user._id));
    rows.users.push({
      id, name: user.userName, email: user.email, passwordHash: user.password,
      role: user.role ?? "user", profileImageId: imageOf(id, user.profilePicture),
      ...created(user),
    });
  }

  // Runs referred to equipment by name. Active equipment wins if a name exists twice.
  const equipmentByName = new Map();
  for (const item of [...equipment].sort((a, b) => (a.status === "active" ? 0 : 1) - (b.status === "active" ? 0 : 1))) {
    const userId = ownerOf("equipment", item, item.owner);
    if (!userId) continue;
    const row = {
      id: uuidv7(), userId, name: item.name,
      status: item.status === "inactive" ? "retired" : "active",
      type: text(item.type), brand: text(item.brand), model: text(item.model),
      description: text(item.description), imageId: imageOf(userId, item.image),
      inUseSince: item.inUseSince ? isoDay(item.inUseSince.getTime()) : null,
      baseDistance: scaled(item.distance, 1000) ?? 0,
      baseDuration: scaled(item.time, 3600) ?? 0,
      deletedAt: null, ...created(item),
    };
    rows.equipment.push(row);
    const name = `${userId}|${item.name}`;
    if (!equipmentByName.has(name)) equipmentByName.set(name, row);
  }

  const linkEquipment = (run, name) => {
    const mapKey = `${run.userId}|${name}`;
    let item =
      equipmentByName.get(mapKey) ??
      equipmentByName.get(`${run.userId}|${RENAMED_EQUIPMENT[name]}`);
    if (!item) {
      // Was deleted in the old app, the run only kept its name
      item = {
        id: uuidv7(), userId: run.userId, name, status: "retired",
        baseDistance: 0, baseDuration: 0, deletedAt: new Date(),
      };
      equipmentByName.set(mapKey, item);
      rows.equipment.push(item);
    }
    rows.links.push({ runId: run.id, equipmentId: item.id });
    // The stored total already contains this run: keep the displayed total unchanged
    if (!item.deletedAt) {
      item.baseDistance -= run.distance ?? 0;
      item.baseDuration -= run.duration ?? 0;
    }
  };

  const calendars = new Map();
  for (const schedule of schedules) calendars.set(key(schedule._id), { schedule });
  for (const log of runs)
    calendars.set(key(log._id), { ...calendars.get(key(log._id)), log });

  for (const { schedule, log } of calendars.values()) {
    const main = schedule ?? log;
    if (schedule && log && key(schedule.user) !== key(log.user))
      throw new Error(`Schedule and runs of ${main._id} belong to different users`);
    const userId = ownerOf(schedule ? "schedules" : "runs", main, main.user);
    if (!userId) continue;
    const journal = {
      id: uuidv7(), userId, title: main.meta.title,
      startDate: isoDay(roundToDay(main.meta.startDate)),
      endDate: isoDay(roundToDay(main.meta.endDate)),
      ...created(main),
    };
    rows.journals.push({ ...journal, legacyId: key(main._id) });

    for (const { week, day, entry } of filledDays(schedule))
      rows.workouts.push({
        id: uuidv7(), userId, journalId: journal.id,
        date: slotDay(schedule.meta.startDate, week, day),
        type: text(entry.type), description: text(entry.description),
        distance: scaled(entry.distance, 1000),
      });

    for (const { week, day, entry } of filledDays(log)) {
      const run = {
        id: uuidv7(), userId, journalId: journal.id,
        title: text(entry.name) ?? text(entry.type) ?? "Run",
        localDate: runDay(log, { week, day, entry }),
        // Only uploaded runs have a real start time
        startedAt: isEmpty(entry.totalTime) ? null : entry.date,
        type: text(entry.type), notes: text(entry.comments),
        distance: scaled(entry.distance, 1000),
        duration: scaled(entry.duration), totalTime: scaled(entry.totalTime),
        pace: scaled(entry.tempo, 60), heartRate: scaled(entry.avg_hr),
        effort: scaled(entry.effort),
        timeSeries: numbers(entry.timeArray), paceSeries: numbers(entry.velocityArray),
      };
      rows.runs.push(run);
      if (!isEmpty(entry.equipment)) linkEquipment(run, entry.equipment);
    }
  }
  return { rows, skipped };
};
