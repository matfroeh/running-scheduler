import { and, eq } from "drizzle-orm";
import { db } from "../index.js";
import { imagesTable } from "../schema.ts";

const owned = (userId, id) =>
  and(eq(imagesTable.id, id), eq(imagesTable.userId, userId));

export const findImage = async (userId, id) =>
  db.select().from(imagesTable).where(owned(userId, id)).get();

export const createImage = async (userId, values) =>
  db
    .insert(imagesTable)
    .values({ ...values, userId })
    .returning({ id: imagesTable.id })
    .get();

export const deleteImage = async (userId, id) =>
  db.delete(imagesTable).where(owned(userId, id)).run().changes > 0;
