-- Migration: Add total_micronutrients to food_logs
-- Run this in your Supabase SQL Editor

ALTER TABLE public.food_logs
ADD COLUMN IF NOT EXISTS total_micronutrients JSONB DEFAULT '{}'::jsonb;
