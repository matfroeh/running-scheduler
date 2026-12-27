import { and, asc, eq } from "drizzle-orm";
import { db } from "../index.js";
import {
  journalsTable,
  runsTable,
  scheduledWorkoutsTable,
} from "../schema.ts";

const owned = (userId, id) =>
  and(eq(journalsTable.id, id), eq(journalsTable.userId, userId));

export const findJournals = async (userId) =>
  db
    .select()
    .from(journalsTable)
    .where(eq(journalsTable.userId, userId))
    .orderBy(asc(journalsTable.startDate))
    .all();

export const findJournal = async (userId, id) =>
  db.select().from(journalsTable).where(owned(userId, id)).get();

export const createJournal = async (userId, { workouts = [], ...values }) =>
  db.transaction((tx) => {
    const journal = tx
      .insert(journalsTable)
      .values({ ...values, userId })
      .returning()
      .get();
    for (const workout of workouts)
      tx.insert(scheduledWorkoutsTable)
        .values({ ...workout, userId, journalId: journal.id })
        .run();
    return journal;
  });

export const updateJournal = async (userId, id, values) =>
  db.update(journalsTable).set(values).where(owned(userId, id)).returning().get();

// Deletes the journal including its runs and workouts
export const deleteJournal = async (userId, id) =>
  db.transaction((tx) => {
    if (!tx.select().from(journalsTable).where(owned(userId, id)).get())
      return false;
    tx.delete(runsTable).where(eq(runsTable.journalId, id)).run();
    tx.delete(scheduledWorkoutsTable)
      .where(eq(scheduledWorkoutsTable.journalId, id))
      .run();
    tx.delete(journalsTable).where(owned(userId, id)).run();
    return true;
  });
