import Joi from 'joi';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  firstName: Joi.string().optional(),
  lastName: Joi.string().optional(),
  phone: Joi.string().optional(),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const otpSendSchema = Joi.object({
  phone: Joi.string().required(),
});

export const otpVerifySchema = Joi.object({
  phone: Joi.string().required(),
  otp: Joi.string().length(6).required(),
});
