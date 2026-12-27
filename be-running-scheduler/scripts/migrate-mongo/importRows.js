import { eq } from "drizzle-orm";
import {
  equipmentTable, imagesTable, journalsTable, runsEquipmentTable, runsTable,
  scheduledWorkoutsTable, usersTable,
} from "../../db/schema.ts";

// Writes everything in one transaction: either all data is imported or nothing
export const importRows = (db, rows) =>
  db.transaction((tx) => {
    const insert = (table, list) => {
      for (const row of list) tx.insert(table).values(row).run();
    };
    // Users and images refer to each other
    insert(usersTable, rows.users.map((user) => ({ ...user, profileImageId: null })));
    insert(imagesTable, rows.images);
    for (const { id, profileImageId, updatedAt } of rows.users)
      if (profileImageId)
        tx.update(usersTable).set({ profileImageId, updatedAt }).where(eq(usersTable.id, id)).run();
    insert(journalsTable, rows.journals.map(({ legacyId, ...journal }) => journal));
    insert(scheduledWorkoutsTable, rows.workouts);
    insert(runsTable, rows.runs);
    insert(equipmentTable, rows.equipment);
    insert(runsEquipmentTable, rows.links);
  });
