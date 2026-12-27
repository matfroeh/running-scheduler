import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { usersTable } from "../schema.ts";

export const findUserById = async (id) =>
  db.select().from(usersTable).where(eq(usersTable.id, id)).get();

export const findUserByEmail = async (email) =>
  db.select().from(usersTable).where(eq(usersTable.email, email)).get();

export const createUser = async (values) =>
  db.insert(usersTable).values(values).returning().get();

export const updateUser = async (id, values) =>
  db.update(usersTable).set(values).where(eq(usersTable.id, id)).returning().get();

// Everything the user owns is removed by the foreign keys
export const deleteUser = async (id) =>
  db.delete(usersTable).where(eq(usersTable.id, id)).run().changes > 0;
