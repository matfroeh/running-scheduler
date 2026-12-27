import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "../index.js";
import { scheduledWorkoutsTable as workouts } from "../schema.ts";

const owned = (userId, id) =>
  and(eq(workouts.id, id), eq(workouts.userId, userId));

export const findWorkouts = async (userId, { from, to, journalId } = {}) =>
  db
    .select()
    .from(workouts)
    .where(
      and(
        eq(workouts.userId, userId),
        journalId && eq(workouts.journalId, journalId),
        from && gte(workouts.date, from),
        to && lte(workouts.date, to)
      )
    )
    .orderBy(asc(workouts.date))
    .all();

export const findWorkout = async (userId, id) =>
  db.select().from(workouts).where(owned(userId, id)).get();

export const createWorkout = async (userId, values) =>
  db.insert(workouts).values({ ...values, userId }).returning().get();

export const updateWorkout = async (userId, id, values) =>
  db
    .update(workouts)
    .set({ ...values, updatedAt: new Date() })
    .where(owned(userId, id))
    .returning()
    .get();

export const deleteWorkout = async (userId, id) =>
  db.delete(workouts).where(owned(userId, id)).run().changes > 0;
