import { Router } from "express";
import {
  createJournal,
  deleteJournal,
  getJournal,
  getJournals,
  updateJournal,
} from "../controllers/journalController.js";
import validateJOI from "../middleware/validateJOI.js";
import { createJournalSchema, updateJournalSchema } from "../joi/journalSchema.js";

const journalRouter = Router();

journalRouter
  .route("/")
  .get(getJournals)
  .post(validateJOI(createJournalSchema), createJournal);
journalRouter
  .route("/:id")
  .get(getJournal)
  .patch(validateJOI(updateJournalSchema), updateJournal)
  .delete(deleteJournal);

export default journalRouter;
