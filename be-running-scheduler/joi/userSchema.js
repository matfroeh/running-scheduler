import Joi from "joi";

const password = Joi.string().min(8).max(20).required();

export const userSchema = Joi.object({
  userName: Joi.string().required(),
  email: Joi.string().required(),
  password,
});

export const loginSchema = Joi.object({
  email: Joi.string().required(),
  password,
});

export const updateUserSchema = Joi.object({
  userName: Joi.string(),
  email: Joi.string(),
  profileImageId: Joi.string().allow(null),
}).min(1);

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: password,
}).unknown(); // the form also sends its confirmation field
