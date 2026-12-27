import Joi from "joi";
import { calendarDay, optionalText } from "./common.js";

// distance and duration are totals including the linked runs
const fields = {
  name: Joi.string(),
  type: Joi.string(),
  status: Joi.string().valid("active", "retired"),
  brand: optionalText(),
  model: optionalText(),
  description: optionalText(),
  imageId: Joi.string().allow(null),
  inUseSince: calendarDay().allow(null),
  distance: Joi.number().integer().min(0),
  duration: Joi.number().integer().min(0),
};

export const createEquipmentSchema = Joi.object({
  ...fields,
  name: fields.name.required(),
  type: fields.type.required(),
});
export const updateEquipmentSchema = Joi.object(fields).min(1);
