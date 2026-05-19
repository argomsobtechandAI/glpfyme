-- 1. Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    role TEXT DEFAULT 'patient', -- admin, doctor, nutritionist, patient
    avatar_url TEXT,
    onboarding_completed BOOLEAN DEFAULT FALSE,
    dob DATE,
    gender TEXT, -- male, female, other
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Clinical Customization
    custom_health_targets JSONB DEFAULT '{}',
    clinical_tags TEXT[] DEFAULT '{}'
);

-- 2. Blood Reports
CREATE TABLE IF NOT EXISTS public.blood_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    analysis_result JSONB,
    status TEXT DEFAULT 'pending', -- pending, processed, verified
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Food Logs
CREATE TABLE IF NOT EXISTS public.food_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    image_url TEXT,
    items JSONB, -- List of food items with nutrition
    total_calories NUMERIC,
    total_protein NUMERIC,
    total_carbs NUMERIC,
    total_fats NUMERIC,
    logged_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. E-commerce: Categories
CREATE TABLE IF NOT EXISTS public.product_categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. E-commerce: Products
CREATE TABLE IF NOT EXISTS public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    category_id UUID REFERENCES public.product_categories(id),
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC NOT NULL,
    stock INTEGER DEFAULT 0,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. E-commerce: Cart
CREATE TABLE IF NOT EXISTS public.cart_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. E-commerce: Orders
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    total_amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, paid, shipped, delivered, cancelled
    shipping_address JSONB,
    payment_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. E-commerce: Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id),
    quantity INTEGER NOT NULL,
    price_at_purchase NUMERIC NOT NULL
);

-- 9. Subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    plan_name TEXT NOT NULL, -- GLPFYME GOLD, etc.
    status TEXT DEFAULT 'active', -- active, expired, cancelled
    start_date TIMESTAMPTZ DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Consultation Slots
CREATE TABLE IF NOT EXISTS public.consultation_slots (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    consultant_id UUID REFERENCES public.profiles(id),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    is_booked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Consultations (Bookings)
CREATE TABLE IF NOT EXISTS public.consultations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES public.profiles(id),
    consultant_id UUID REFERENCES public.profiles(id),
    slot_id UUID REFERENCES public.consultation_slots(id),
    status TEXT DEFAULT 'scheduled', -- scheduled, completed, cancelled
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Certifications: Courses
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Certifications: Modules
CREATE TABLE IF NOT EXISTS public.modules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT,
    video_url TEXT,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Certifications: Quiz Results
CREATE TABLE IF NOT EXISTS public.quiz_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    course_id UUID REFERENCES public.courses(id),
    score NUMERIC NOT NULL,
    passed BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Payments log
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    amount NUMERIC NOT NULL,
    currency TEXT DEFAULT 'INR',
    status TEXT, -- success, failure, pending
    gateway_order_id TEXT,
    gateway_payment_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Health Metrics (Structured Biomarkers)
CREATE TABLE IF NOT EXISTS public.health_metrics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    report_id UUID REFERENCES public.blood_reports(id),
    
    -- Metabolic
    glucose NUMERIC,
    hba1c NUMERIC,
    
    -- Lipid Profile
    cholesterol NUMERIC,
    hdl NUMERIC,
    ldl NUMERIC,
    triglycerides NUMERIC,
    vldl NUMERIC,
    
    -- Liver Function
    sgot NUMERIC,
    sgpt NUMERIC,
    ggt NUMERIC,
    bilirubin NUMERIC,
    
    -- Kidney Function
    creatinine NUMERIC,
    urea NUMERIC,
    uric_acid NUMERIC,
    
    -- Nutrients
    calcium NUMERIC,
    vitamin_d NUMERIC,
    vitamin_b12 NUMERIC,
    tsh NUMERIC,

    -- Metadata
    units JSONB DEFAULT '{}',
    status_labels JSONB DEFAULT '{}',
    
    recorded_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. Lifestyle Logs
CREATE TABLE IF NOT EXISTS public.lifestyle_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    steps INTEGER DEFAULT 0,
    sleep_hours NUMERIC,
    water_intake_ml INTEGER DEFAULT 0,
    stress_level INTEGER, -- 1 to 10
    source TEXT DEFAULT 'manual', -- manual, sensor
    logged_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. Health Score Logs (Algorithm History)
CREATE TABLE IF NOT EXISTS public.health_score_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    overall_index INTEGER NOT NULL,
    pillar_scores JSONB, -- {metabolic: 85, lipid: 70, etc.}
    lifestyle_impact INTEGER,
    calculated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. Health Projections (Prediction Engine)
CREATE TABLE IF NOT EXISTS public.health_projections (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    metric_name TEXT NOT NULL, -- glucose, hba1c, etc.
    current_value NUMERIC,
    predicted_value NUMERIC,
    target_date TIMESTAMPTZ NOT NULL,
    confidence_score NUMERIC, -- 0.0 to 1.0
    insight_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -- Enable RLS
-- ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.blood_reports ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;

-- Triggers for Profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
