// SQLite schema (Drizzle ORM), based on the data model of running-journal-native.
// After a change, run "npm run db:generate" to create the SQL migration in db/migrations.
//
// A journal is a training block of several weeks. It holds the planned workouts
// (scheduled_workouts) and the runs actually done (runs).
//
// Units: distances in metres, durations in seconds, pace in seconds per kilometre.
// Calendar days are stored as YYYY-MM-DD text, so they do not depend on a time zone.
// Points in time (startedAt, createdAt, ...) are Unix timestamps.
import {
  blob,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { uuidv7 } from "../utils/uuid.js";

const common = () => ({
  id: text().primaryKey().$defaultFn(uuidv7),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});

const ownerId = () =>
  text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" });

export const usersTable = sqliteTable("users", {
  ...common(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  // "admin" can only be set directly in the database
  role: text({ enum: ["user", "admin", "demo"] }).notNull().default("user"),
  profileImageId: text("profile_image_id").references(
    (): AnySQLiteColumn => imagesTable.id,
    { onDelete: "set null" }
  ),
});

export const imagesTable = sqliteTable("images", {
  ...common(),
  userId: ownerId(),
  name: text(),
  contentType: text("content_type").notNull(),
  data: blob({ mode: "buffer" }).notNull(),
});

export const journalsTable = sqliteTable(
  "journals",
  {
    ...common(),
    userId: ownerId(),
    title: text().notNull(),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
  },
  (table) => [index("journals_user_idx").on(table.userId, table.startDate)]
);

export const runsTable = sqliteTable(
  "runs",
  {
    ...common(),
    userId: ownerId(),
    journalId: text("journal_id").references(() => journalsTable.id, {
      onDelete: "set null",
    }),
    title: text().notNull(),
    localDate: text("local_date").notNull(), // calendar day of the run
    startedAt: integer("started_at", { mode: "timestamp" }), // only known for uploaded runs
    type: text(), // long run, tempo run, ...
    notes: text(),
    distance: integer(),
    duration: integer(), // time in motion
    totalTime: integer("total_time"), // including pauses
    pace: integer(),
    heartRate: integer("heart_rate"),
    effort: integer(), // 1-10
    // Pace chart: minutes since the start, and min/km at that time
    timeSeries: text("time_series", { mode: "json" }).$type<number[]>(),
    paceSeries: text("pace_series", { mode: "json" }).$type<number[]>(),
  },
  (table) => [
    index("runs_user_idx").on(table.userId, table.localDate),
    index("runs_journal_idx").on(table.journalId),
  ]
);

export const scheduledWorkoutsTable = sqliteTable(
  "scheduled_workouts",
  {
    ...common(),
    userId: ownerId(),
    journalId: text("journal_id").references(() => journalsTable.id, {
      onDelete: "set null",
    }),
    date: text(), // optional, as there could be pre-defined workouts
    title: text(),
    type: text(), // also rest days, strength training, ...
    description: text(),
    distance: integer(),
    duration: integer(),
  },
  (table) => [
    index("workouts_user_idx").on(table.userId, table.date),
    index("workouts_journal_idx").on(table.journalId),
  ]
);

export const equipmentTable = sqliteTable(
  "equipment",
  {
    ...common(),
    userId: ownerId(),
    name: text().notNull(),
    status: text({ enum: ["active", "retired"] }).notNull().default("active"),
    type: text(),
    brand: text(),
    model: text(),
    description: text(),
    imageId: text("image_id").references(() => imagesTable.id, {
      onDelete: "set null",
    }),
    inUseSince: text("in_use_since"), // YYYY-MM-DD
    // Usage that does not come from linked runs. Total = base + sum of linked runs.
    baseDistance: integer("base_distance").notNull().default(0),
    baseDuration: integer("base_duration").notNull().default(0),
    // Deleted equipment is hidden, but its name is still shown on old runs
    deletedAt: integer("deleted_at", { mode: "timestamp" }),
  },
  (table) => [index("equipment_user_idx").on(table.userId)]
);

export const runsEquipmentTable = sqliteTable(
  "runs_equipment_mapping",
  {
    runId: text("run_id")
      .notNull()
      .references(() => runsTable.id, { onDelete: "cascade" }),
    equipmentId: text("equipment_id")
      .notNull()
      .references(() => equipmentTable.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.runId, table.equipmentId] }),
    index("runs_equipment_equipment_idx").on(table.equipmentId),
  ]
);
