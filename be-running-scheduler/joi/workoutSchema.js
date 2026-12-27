import Joi from "joi";
import { amount, calendarDay, optionalText } from "./common.js";

const fields = {
  date: calendarDay().allow(null),
  title: optionalText(),
  type: optionalText(),
  description: optionalText(),
  distance: amount(),
  duration: amount(),
};

// Workout as part of a new journal
export const journalWorkoutSchema = Joi.object(fields);
export const createWorkoutSchema = Joi.object({
  ...fields,
  journalId: Joi.string().allow(null),
});
export const updateWorkoutSchema = createWorkoutSchema.min(1);
