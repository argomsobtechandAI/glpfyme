import { supabaseAdmin } from '../src/services/supabase.service.js';
import { calculateHealthScore } from '../src/services/prediction.service.js';

async function seedRahulVerma() {
  console.log('--- INITIALIZING CLINICAL SEEDING: RAHUL VERMA ---');

  const userId = '4ec2fc4f-21f9-424d-8281-669f93c67010';
  
  // 1. Seed 7 Days of Lifestyle Logs
  const lifestyleLogs = [];
  for (let i = 7; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    lifestyleLogs.push({
      user_id: userId,
      steps: 7000 + Math.floor(Math.random() * 3000),
      sleep_hours: 6.5 + Math.random() * 1.5,
      stress_level: 4 + Math.floor(Math.random() * 3),
      hydration: 2.0 + Math.random(),
      logged_at: date.toISOString()
    });
  }
  
  // Clean existing and insert new
  await supabaseAdmin.from('lifestyle_logs').delete().eq('user_id', userId);
  await supabaseAdmin.from('lifestyle_logs').insert(lifestyleLogs);
  console.log('✔ 7-Day Lifestyle Trend Injected');

  // 2. Seed Baseline Clinical Markers (18 Metrics)
  const metrics = {
    user_id: userId,
    glucose: 110,
    hba1c: 6.1,
    ldl: 145,
    hdl: 38,
    triglycerides: 170,
    sgpt: 48,
    sgot: 42,
    bilirubin: 1.1,
    creatinine: 1.2,
    uric_acid: 7.1,
    urea: 35,
    vitamin_d: 22,
    vitamin_b12: 240,
    iron: 65,
    calcium: 8.8,
    hemoglobin: 13.2,
    recorded_at: new Date().toISOString()
  };

  await supabaseAdmin.from('health_metrics').delete().eq('user_id', userId);
  await supabaseAdmin.from('health_metrics').insert([metrics]);
  console.log('✔ 18-Marker Clinical Baseline Established');

  console.log('\n--- RAHUL VERMA DATA SEEDING COMPLETE ---');
}

seedRahulVerma().catch(console.error);
