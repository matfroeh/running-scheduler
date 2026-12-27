import { Router } from "express";
import {
  createRun,
  deleteRun,
  getRun,
  getRuns,
  updateRun,
} from "../controllers/runController.js";
import validateJOI from "../middleware/validateJOI.js";
import { createRunSchema, updateRunSchema } from "../joi/runSchema.js";
import { rangeQuerySchema } from "../joi/common.js";

const runRouter = Router();

runRouter
  .route("/")
  .get(validateJOI(rangeQuerySchema, "query"), getRuns)
  .post(validateJOI(createRunSchema), createRun);
runRouter
  .route("/:id")
  .get(getRun)
  .patch(validateJOI(updateRunSchema), updateRun)
  .delete(deleteRun);

export default runRouter;
