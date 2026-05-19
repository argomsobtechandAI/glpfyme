-- 005_add_vitals_to_profiles.sql
-- This migration adds explicit columns for capturing the user's current 
-- height and weight, rather than storing them in custom_health_targets.

ALTER TABLE public.profiles
ADD COLUMN height NUMERIC,
ADD COLUMN weight NUMERIC;
