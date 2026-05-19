import { supabaseAdmin } from '../src/services/supabase.service.js';
import { calculateHealthScore } from '../src/services/prediction.service.js';
import { v4 as uuidv4 } from 'uuid';

async function seedClinicalData() {
  console.log('--- INITIALIZING CLINICAL DATA INFILTRATION ---');

  const userId = '2c68fdd3-ee75-4a6e-b264-c9ef668a469f'; // Existing patient: Amit
  
  console.log('✔ Target Identity Acquired: Amit');

  // 2. Seed 30 Days of Lifestyle Logs
  const lifestyleLogs = [];
  for (let i = 30; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    lifestyleLogs.push({
      user_id: userId,
      steps: 8000 + Math.floor(Math.random() * 4000),
      sleep_hours: 7 + Math.random() * 2,
      stress_level: 2 + Math.floor(Math.random() * 3),
      hydration: 2 + Math.random(),
      logged_at: date.toISOString()
    });
  }
  await supabaseAdmin.from('lifestyle_logs').insert(lifestyleLogs);
  console.log('✔ 30-Day Lifestyle Logs Infiltrated');

  // 3. Seed Clinical Markers (18 Metrics)
  const clinicalMetrics = {
    user_id: userId,
    glucose: 102,
    hba1c: 5.7,
    ldl: 135,
    hdl: 42,
    triglycerides: 155,
    sgpt: 42,
    sgot: 38,
    bilirubin: 0.9,
    creatinine: 1.0,
    uric_acid: 6.2,
    urea: 28,
    vitamin_d: 28,
    vitamin_b12: 310,
    iron: 85,
    calcium: 9.2,
    hemoglobin: 14.1,
    recorded_at: new Date().toISOString()
  };

  await supabaseAdmin.from('health_metrics').delete().eq('user_id', userId);
  await supabaseAdmin.from('health_metrics').insert([clinicalMetrics]);
  console.log('✔ Clinical Baseline Solidified in health_metrics');

  const aiOutput = await calculateHealthScore(userId, clinicalMetrics, lifestyleLogs[30]);

  // Save Health Score
  await supabaseAdmin.from('health_score_logs').insert({
    user_id: userId,
    overall_index: aiOutput.overall_index,
    pillar_scores: aiOutput.pillar_scores,
    lifestyle_impact: aiOutput.lifestyle_impact,
    logged_at: new Date().toISOString()
  });

  // Save 18-Marker Projections
  const projections = aiOutput.projections.map(p => ({
    user_id: userId,
    metric_name: p.metric_name,
    current_value: p.current_value,
    predicted_value: p.predicted_value,
    confidence_score: p.confidence_score,
    insight_text: p.insight_text,
    created_at: new Date().toISOString()
  }));

  await supabaseAdmin.from('health_projections').insert(projections);
  console.log('✔ 18-Marker AI Projections Realized');

  console.log('\n--- DATA INFILTRATION COMPLETE ---');
  console.log('Search for "AI Projection Patient" in the Admin Panel.');
}

seedClinicalData().catch(console.error);
