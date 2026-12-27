import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "../index.js";
import {
  equipmentTable,
  imagesTable,
  runsEquipmentTable,
  runsTable,
} from "../schema.ts";

const visible = (userId, id) =>
  and(
    eq(equipmentTable.userId, userId),
    isNull(equipmentTable.deletedAt),
    id && eq(equipmentTable.id, id)
  );

// Total usage = base value + sum of the linked runs
const selectWithTotals = (condition) =>
  db
    .select({
      equipment: equipmentTable,
      runDistance: sql`coalesce(sum(${runsTable.distance}), 0)`.mapWith(Number),
      runDuration: sql`coalesce(sum(${runsTable.duration}), 0)`.mapWith(Number),
    })
    .from(equipmentTable)
    .leftJoin(runsEquipmentTable, eq(runsEquipmentTable.equipmentId, equipmentTable.id))
    .leftJoin(runsTable, eq(runsTable.id, runsEquipmentTable.runId))
    .where(condition)
    .groupBy(equipmentTable.id)
    .orderBy(asc(equipmentTable.createdAt), asc(equipmentTable.id))
    .all()
    .map(({ equipment, runDistance, runDuration }) => {
      const { baseDistance, baseDuration, deletedAt, ...rest } = equipment;
      return {
        ...rest,
        distance: baseDistance + runDistance,
        duration: baseDuration + runDuration,
      };
    });

export const findEquipmentList = async (userId) =>
  selectWithTotals(visible(userId));

export const findEquipment = async (userId, id) =>
  selectWithTotals(visible(userId, id))[0];

export const createEquipment = async (
  userId,
  { distance = 0, duration = 0, ...values }
) => {
  const { id } = db
    .insert(equipmentTable)
    .values({ ...values, userId, baseDistance: distance, baseDuration: duration })
    .returning({ id: equipmentTable.id })
    .get();
  return findEquipment(userId, id);
};

const deleteImageRow = (tx, userId, imageId) =>
  tx
    .delete(imagesTable)
    .where(and(eq(imagesTable.id, imageId), eq(imagesTable.userId, userId)))
    .run();

// distance and duration are new totals, so only the base value is adjusted.
// A replaced image is deleted.
export const updateEquipment = async (userId, id, values) => {
  const current = await findEquipment(userId, id);
  if (!current) return undefined;
  const { distance, duration, ...changes } = values;
  if (distance !== undefined)
    changes.baseDistance = sql`${equipmentTable.baseDistance} + ${distance - current.distance}`;
  if (duration !== undefined)
    changes.baseDuration = sql`${equipmentTable.baseDuration} + ${duration - current.duration}`;

  db.transaction((tx) => {
    tx.update(equipmentTable)
      .set({ ...changes, updatedAt: new Date() })
      .where(visible(userId, id))
      .run();
    if (
      current.imageId &&
      changes.imageId !== undefined &&
      changes.imageId !== current.imageId
    )
      deleteImageRow(tx, userId, current.imageId);
  });
  return findEquipment(userId, id);
};

export const deleteEquipment = async (userId, id) => {
  const current = await findEquipment(userId, id);
  if (!current) return false;
  db.transaction((tx) => {
    tx.update(equipmentTable)
      .set({ deletedAt: new Date() })
      .where(visible(userId, id))
      .run();
    if (current.imageId) deleteImageRow(tx, userId, current.imageId);
  });
  return true;
};
