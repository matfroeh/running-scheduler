import { and, asc, eq, getTableColumns, gte, inArray, lte } from "drizzle-orm";
import { db } from "../index.js";
import { equipmentTable, runsEquipmentTable, runsTable } from "../schema.ts";

const owned = (userId, id) =>
  and(eq(runsTable.id, id), eq(runsTable.userId, userId));

const { timeSeries, paceSeries, ...columnsWithoutSeries } =
  getTableColumns(runsTable);

// Adds equipment: [{ id, name }] to each run
const withEquipment = (runs, condition) => {
  const links = db
    .select({
      runId: runsEquipmentTable.runId,
      id: equipmentTable.id,
      name: equipmentTable.name,
    })
    .from(runsEquipmentTable)
    .innerJoin(equipmentTable, eq(equipmentTable.id, runsEquipmentTable.equipmentId))
    .innerJoin(runsTable, eq(runsTable.id, runsEquipmentTable.runId))
    .where(condition)
    .all();
  const byRun = Map.groupBy(links, (link) => link.runId);
  return runs.map((run) => ({
    ...run,
    equipment: (byRun.get(run.id) ?? []).map(({ id, name }) => ({ id, name })),
  }));
};

export const findRuns = async (userId, { from, to } = {}) => {
  const condition = and(
    eq(runsTable.userId, userId),
    from && gte(runsTable.localDate, from),
    to && lte(runsTable.localDate, to)
  );
  const runs = db
    .select(columnsWithoutSeries)
    .from(runsTable)
    .where(condition)
    .orderBy(asc(runsTable.localDate), asc(runsTable.startedAt))
    .all();
  return withEquipment(runs, condition);
};

export const findRunsByJournal = async (userId, journalId) => {
  const condition = and(
    eq(runsTable.userId, userId),
    eq(runsTable.journalId, journalId)
  );
  const runs = db
    .select()
    .from(runsTable)
    .where(condition)
    .orderBy(asc(runsTable.localDate), asc(runsTable.startedAt))
    .all();
  return withEquipment(runs, condition);
};

export const findRun = async (userId, id) => {
  const condition = owned(userId, id);
  return withEquipment(
    db.select().from(runsTable).where(condition).all(),
    condition
  )[0];
};

const setEquipment = (tx, runId, equipmentIds) => {
  tx.delete(runsEquipmentTable).where(eq(runsEquipmentTable.runId, runId)).run();
  if (equipmentIds.length)
    tx.insert(runsEquipmentTable)
      .values(equipmentIds.map((equipmentId) => ({ runId, equipmentId })))
      .run();
};

export const createRun = async (userId, { equipmentIds = [], ...values }) => {
  const id = db.transaction((tx) => {
    const run = tx
      .insert(runsTable)
      .values({ ...values, userId })
      .returning({ id: runsTable.id })
      .get();
    setEquipment(tx, run.id, equipmentIds);
    return run.id;
  });
  return findRun(userId, id);
};

export const updateRun = async (userId, id, { equipmentIds, ...values }) => {
  const found = db.transaction((tx) => {
    const { changes } = tx
      .update(runsTable)
      .set({ ...values, updatedAt: new Date() })
      .where(owned(userId, id))
      .run();
    if (changes && equipmentIds) setEquipment(tx, id, equipmentIds);
    return changes > 0;
  });
  return found ? findRun(userId, id) : undefined;
};

export const deleteRun = async (userId, id) =>
  db.delete(runsTable).where(owned(userId, id)).run().changes > 0;

export const ownsAllEquipment = async (userId, ids) =>
  db
    .select({ id: equipmentTable.id })
    .from(equipmentTable)
    .where(and(eq(equipmentTable.userId, userId), inArray(equipmentTable.id, ids)))
    .all().length === new Set(ids).size;
