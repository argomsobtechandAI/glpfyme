import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function createPatientCase(email, firstName, lastName, tags, targets, baseMetrics, projectionData) {
  console.log(`🚀 Seeding Case: ${firstName} ${lastName} (${email})...`);

  // 1. Auth User
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email,
    password: 'DemoPassword123',
    email_confirm: true,
    user_metadata: { first_name: firstName, last_name: lastName }
  });

  const userId = (authError && authError.message.includes('already registered'))
    ? (await supabase.auth.admin.listUsers()).data.users.find(u => u.email === email).id
    : authUser.user.id;

  // 2. Profile
  await supabase.from('profiles').upsert({
    id: userId,
    email,
    first_name: firstName,
    last_name: lastName,
    role: 'patient',
    clinical_tags: tags,
    custom_health_targets: targets
  });

  // 3. Health Scores
  const scoreLogs = [
    { user_id: userId, overall_index: 55, pillar_scores: { metabolic: 50, lipid: 50, liver: 60, kidney: 60, nutrients: 55 }, lifestyle_impact: 30, calculated_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    { user_id: userId, overall_index: 68, pillar_scores: { metabolic: 65, lipid: 68, liver: 75, kidney: 70, nutrients: 65 }, lifestyle_impact: 60, calculated_at: new Date() }
  ];
  await supabase.from('health_score_logs').insert(scoreLogs);

  // 4. Blood Reports
  await supabase.from('blood_reports').insert([
    { user_id: userId, file_url: 'https://example.com/report.pdf', status: 'processed', analysis_result: baseMetrics, created_at: new Date() }
  ]);

  // 5. AI Projections
  const projections = projectionData.map(p => ({
    user_id: userId,
    metric_name: p.name,
    current_value: p.current,
    predicted_value: p.predicted,
    target_date: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 3 months later
    confidence_score: 0.85,
    insight_text: p.insight
  }));
  await supabase.from('health_projections').insert(projections);

  // 6. Lifestyle & Food
  const lifestyle = { user_id: userId, steps: 5000, water_intake_ml: 1500, stress_level: 7, sleep_hours: 6, logged_at: new Date() };
  await supabase.from('lifestyle_logs').insert([lifestyle]);
}

async function runSeed() {
  // Case 1: Metabolic Syndrome
  await createPatientCase(
    'amit.metabolic@glpfyme.com', 'Amit', 'Sharma',
    ['Metabolic Syndrome', 'Pre-Diabetic'],
    { glucose: { min: 80, max: 100 } },
    { "Metabolic": { "Glucose": { "value": 115, "unit": "mg/dL", "status": "High" }, "HbA1c": { "value": 6.2, "unit": "%", "status": "Risk" } } },
    [{ name: 'HbA1c', current: 6.2, predicted: 5.6, insight: 'Projected 10% reduction within 90 days following Low-GI nutrition plan.' }]
  );

  // Case 2: Lipid Risk
  await createPatientCase(
    'priya.lipid@glpfyme.com', 'Priya', 'Singh',
    ['Dyslipidemia', 'High Risk'],
    { ldl: { min: 0, max: 100 } },
    { "Lipid": { "LDL": { "value": 168, "unit": "mg/dL", "status": "High" }, "HDL": { "value": 38, "unit": "mg/dL", "status": "Low" } } },
    [{ name: 'LDL Cholesterol', current: 168, predicted: 125, insight: 'Significant improvement predicted with Omega-3 supplementation and aerobic optimization.' }]
  );

  // Case 3: Liver Stress
  await createPatientCase(
    'rahul.liver@glpfyme.com', 'Rahul', 'Verma',
    ['Fatty Liver', 'Elevated Enzymes'],
    { sgpt: { min: 0, max: 40 } },
    { "Liver": { "SGPT": { "value": 85, "unit": "U/L", "status": "High" }, "SGOT": { "value": 72, "unit": "U/L", "status": "High" } } },
    [{ name: 'SGPT', current: 85, predicted: 42, insight: 'Hepatic enzyme stabilization expected following alcohol cessation and antioxidant therapy.' }]
  );

  // Case 4: Kidney Monitoring
  await createPatientCase(
    'sanjay.kidney@glpfyme.com', 'Sanjay', 'Gupta',
    ['Early Renal Strain'],
    { creatinine: { min: 0.7, max: 1.3 } },
    { "Kidney": { "Creatinine": { "value": 1.5, "unit": "mg/dL", "status": "High" }, "Urea": { "value": 45, "unit": "mg/dL", "status": "High" } } },
    [{ name: 'Creatinine', current: 1.5, predicted: 1.2, insight: 'Renal filtration efficiency projected to normalize with controlled protein intake and hydration.' }]
  );

  // Case 5: Nutrient Deficiency
  await createPatientCase(
    'anjali.nutrients@glpfyme.com', 'Anjali', 'Nair',
    ['Chronic Fatigue', 'Bone Health'],
    { vitamin_d: { min: 30, max: 100 } },
    { "Nutrients": { "Vitamin D": { "value": 12, "unit": "ng/mL", "status": "Low" }, "Vitamin B12": { "value": 180, "unit": "pg/mL", "status": "Low" } } },
    [{ name: 'Vitamin D', current: 12, predicted: 45, insight: 'Optimal therapeutic levels achievable within 12 weeks of high-dose supplementation.' }]
  );

  console.log('✅ Success! 5 Diagnostic Case Studies are now LIVE.');
}

runSeed();
