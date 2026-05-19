-- 006_create_weight_logs.sql
-- This migration creates a table to track historical weight logs for the user dashboard chart.

CREATE TABLE IF NOT EXISTS public.weight_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    weight NUMERIC NOT NULL,
    logged_at TIMESTAMPTZ DEFAULT NOW()
);

-- Note: We could add an RLS policy here, but for now we rely on the backend.
