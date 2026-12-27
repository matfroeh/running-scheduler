import Joi from "joi";
import { amount, calendarDay, optionalText } from "./common.js";

const fields = {
  journalId: Joi.string().allow(null),
  title: Joi.string(),
  localDate: calendarDay(),
  startedAt: Joi.date().iso().allow(null),
  type: optionalText(),
  notes: optionalText(),
  distance: amount(),
  duration: amount(),
  totalTime: amount(),
  pace: amount(),
  heartRate: amount(),
  effort: amount().max(10),
  timeSeries: Joi.array().items(Joi.number()).allow(null),
  paceSeries: Joi.array().items(Joi.number()).allow(null),
  equipmentIds: Joi.array().items(Joi.string()).unique(),
};

export const createRunSchema = Joi.object({
  ...fields,
  title: fields.title.required(),
  localDate: fields.localDate.required(),
});
export const updateRunSchema = Joi.object(fields).min(1);
