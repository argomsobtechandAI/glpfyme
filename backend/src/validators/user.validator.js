import Joi from 'joi';

export const updateMeSchema = Joi.object({
  first_name: Joi.string().optional(),
  last_name: Joi.string().optional(),
  email: Joi.string().email().optional(),
  phone: Joi.string().optional(),
  dob: Joi.date().optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  unit_preference: Joi.string().valid('metric', 'imperial').optional(),
  custom_health_targets: Joi.object().optional(),
});

export const healthProfileSchema = Joi.object({
  weight: Joi.number().positive().required(),
  height: Joi.number().positive().required(),
  targetWeight: Joi.number().positive().optional(),
  activityLevel: Joi.string().valid('sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active').optional(),
});

export const addressSchema = Joi.object({
  address_line1: Joi.string().required(),
  address_line2: Joi.string().allow('', null).optional(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  postal_code: Joi.string().required(),
  country: Joi.string().default('India'),
  is_default: Joi.boolean().default(false),
  type: Joi.string().valid('home', 'work', 'other').default('home'),
});
