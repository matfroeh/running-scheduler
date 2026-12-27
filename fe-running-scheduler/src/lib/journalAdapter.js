// Converts between the API (flat lists, metres, seconds) and the calendar shape used
// by the components: { _id, meta, weeks: { week1: { days: { day1: {...} } } } } with
// km, min/km and hours. The week starts with day1 (Monday) and ends with day0 (Sunday).
// A day of the schedule is the planned workout, a day of the runs is { date, runs: [...] }.
import dayjs from "dayjs";

const DAY_KEYS = ["day1", "day2", "day3", "day4", "day5", "day6", "day0"];
const DAY_MS = 24 * 60 * 60 * 1000;

const dayNumber = (localDate) => Math.round(Date.parse(localDate) / DAY_MS);
const addDays = (localDate, days) =>
  new Date(Date.parse(localDate) + days * DAY_MS).toISOString().slice(0, 10);
const round = (value, digits) => Number(value.toFixed(digits));

// API to components: missing values are undefined
const fromUnit = (value, factor, digits) =>
  value === null || value === undefined
    ? undefined
    : round(value / factor, digits);
// Components to API: numbers can come from input fields as strings. Missing values are null
const toUnit = (value, factor = 1) => {
  if (value === null || value === undefined || value === "") return null;
  const result = Math.round(Number(value) * factor);
  return Number.isFinite(result) ? Math.max(result, 0) : null;
};
const toText = (value) => value || null;

/* ---------- API to components ---------- */

const toRunDay = (run) => ({
  _id: run.id,
  date: run.localDate,
  startedAt: run.startedAt ?? undefined,
  name: run.title,
  type: run.type ?? undefined,
  distance: fromUnit(run.distance, 1000, 2),
  duration: run.duration ?? undefined,
  totalTime: run.totalTime ?? undefined,
  tempo: fromUnit(run.pace, 60, 4),
  avg_hr: run.heartRate ?? undefined,
  effort: run.effort ?? undefined,
  comments: run.notes ?? undefined,
  equipment: run.equipment?.[0]?.name,
  equipmentId: run.equipment?.[0]?.id,
  timeArray: run.timeSeries ?? [],
  velocityArray: run.paceSeries ?? [],
});

const toWorkoutDay = (workout) => ({
  _id: workout.id,
  date: workout.date,
  type: workout.type ?? undefined,
  distance: fromUnit(workout.distance, 1000, 2),
  description: workout.description ?? undefined,
});

export const toMeta = ({ id, title, startDate, endDate }) => ({
  _id: id,
  meta: {
    title,
    startDate,
    endDate,
    weeks: Math.ceil((dayNumber(endDate) - dayNumber(startDate) + 1) / 7),
  },
});

// Every day of the journal exists. toDay creates it from the date and its entries.
const toCalendar = (journal, entries, toDay) => {
  const calendar = toMeta(journal);
  const byDate = Map.groupBy(entries, (entry) => entry.date);

  const weeks = {};
  for (let week = 0; week < calendar.meta.weeks; week++) {
    weeks[`week${week + 1}`] = {
      days: Object.fromEntries(
        DAY_KEYS.map((key, index) => {
          const date = addDays(journal.startDate, week * 7 + index);
          return [key, toDay(date, byDate.get(date) ?? [])];
        })
      ),
    };
  }
  return { ...calendar, weeks };
};

// Runs without a start time come last
const byStartTime = (a, b) =>
  (a.startedAt ?? "9").localeCompare(b.startedAt ?? "9");

export const toRunCalendar = (journal, runs) =>
  toCalendar(journal, runs.map(toRunDay), (date, dayRuns) => ({
    date,
    runs: dayRuns.sort(byStartTime),
  }));

export const toCalendars = (journal) => ({
  schedule: toCalendar(
    journal,
    journal.workouts.map(toWorkoutDay),
    // one planned workout per day, without one the day only has a date
    (date, [workout]) => workout ?? { date }
  ),
  runs: toRunCalendar(journal, journal.runs),
});

export const toEquipmentItem = (equipment) => ({
  ...equipment,
  _id: equipment.id,
  image: equipment.imageId,
  distance: fromUnit(equipment.distance, 1000, 2),
  time: fromUnit(equipment.duration, 3600, 2),
});

/* ---------- Components to API ---------- */

// The fields that can be edited in the run details
export const toRunPayload = (day) => ({
  title: day.name,
  type: toText(day.type),
  notes: toText(day.comments),
  distance: toUnit(day.distance, 1000),
  heartRate: toUnit(day.avg_hr),
  effort: toUnit(day.effort),
});

// data: result of processGpxData. Replaces everything if the run was uploaded before
export const toUploadedRunPayload = (data) => ({
  ...toRunPayload(data),
  localDate: dayjs(data.date).format("YYYY-MM-DD"),
  startedAt: data.date,
  duration: toUnit(data.duration),
  totalTime: toUnit(data.totalTime),
  pace: toUnit(data.tempo, 60),
  timeSeries: data.timeArray.map((value) => Number(value) || 0),
  paceSeries: data.velocityArray.map((value) => Number(value) || 0),
  equipmentIds: [],
});

export const toWorkoutPayload = (day) => ({
  type: toText(day.type),
  description: toText(day.description),
  distance: toUnit(day.distance, 1000),
});

// schedule: result of processFormDataFromScheduler, with Date objects in local time
export const toJournalPayload = ({ meta, weeks }) => {
  const localDay = (date) => dayjs(date).format("YYYY-MM-DD");
  return {
    title: meta.title,
    startDate: localDay(meta.startDate),
    endDate: localDay(meta.endDate),
    workouts: Object.values(weeks).flatMap(({ days }) =>
      Object.values(days).map((day) => ({
        date: localDay(day.date),
        ...toWorkoutPayload(day),
      }))
    ),
  };
};

// original: the item before editing. Totals are only sent if they were changed,
// so that rounding for the display does not alter them.
export const toEquipmentPayload = (item, original = {}) => {
  const payload = {
    name: item.name,
    type: item.type,
    status: item.status,
    brand: toText(item.brand),
    model: toText(item.model),
    description: toText(item.description),
    inUseSince: item.inUseSince || null,
    imageId: item.image || null,
  };
  if (Number(item.distance) !== original.distance)
    payload.distance = toUnit(item.distance, 1000) ?? 0;
  if (Number(item.time) !== original.time)
    payload.duration = toUnit(item.time, 3600) ?? 0;
  return payload;
};
