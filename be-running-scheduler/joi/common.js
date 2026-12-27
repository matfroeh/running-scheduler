import Joi from "joi";

export const calendarDay = () => Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");
export const amount = () => Joi.number().integer().min(0).allow(null);
export const optionalText = () => Joi.string().allow("", null);

// ?from=YYYY-MM-DD&to=YYYY-MM-DD
export const rangeQuerySchema = Joi.object({
  from: calendarDay(),
  to: calendarDay(),
});
