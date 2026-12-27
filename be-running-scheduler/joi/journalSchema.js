import Joi from "joi";
import { calendarDay } from "./common.js";
import { journalWorkoutSchema } from "./workoutSchema.js";

export const createJournalSchema = Joi.object({
  title: Joi.string().required(),
  startDate: calendarDay().required(),
  endDate: calendarDay().required(),
  workouts: Joi.array().items(journalWorkoutSchema),
});

export const updateJournalSchema = Joi.object({
  title: Joi.string().required(),
});
