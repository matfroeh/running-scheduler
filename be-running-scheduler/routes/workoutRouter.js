import { Router } from "express";
import {
  createWorkout,
  deleteWorkout,
  getWorkout,
  getWorkouts,
  updateWorkout,
} from "../controllers/workoutController.js";
import validateJOI from "../middleware/validateJOI.js";
import { createWorkoutSchema, updateWorkoutSchema } from "../joi/workoutSchema.js";
import { rangeQuerySchema } from "../joi/common.js";

const workoutRouter = Router();

workoutRouter
  .route("/")
  .get(validateJOI(rangeQuerySchema, "query"), getWorkouts)
  .post(validateJOI(createWorkoutSchema), createWorkout);
workoutRouter
  .route("/:id")
  .get(getWorkout)
  .patch(validateJOI(updateWorkoutSchema), updateWorkout)
  .delete(deleteWorkout);

export default workoutRouter;
