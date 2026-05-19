import { calculateHealthScore } from '../src/services/prediction.service.js';

async function runSimulation() {
  const mockMetrics = {
    glucose: 105,
    hba1c: 5.8,
    ldl: 140,
    triglycerides: 160,
    alt: 45,
    creatinine: 1.1,
    vitamin_d: 25
  };

  const userId = '6c21e649-e587-43f1-b842-83e970a09e0a';
  const mockProfile = {
    dob: '1990-01-01',
    gender: 'male',
    custom_health_targets: {},
    clinical_tags: []
  };

  console.log('--- STARTING CLINICAL AI SIMULATION ---');

  // 1. TEST OPTIMIZED LIFESTYLE
  console.log('\n[SCENARIO 1: OPTIMIZED LIFESTYLE]');
  const result1 = await calculateHealthScore(userId, mockMetrics, {
    steps: 10000,
    sleep_hours: 8,
    stress_level: 2,
    hydration: 3
  }, {}, mockProfile);
  console.log('Overall Health Index:', result1.overall_index);
  console.log('Top Projections:', result1.projections.slice(0, 3));

  // 2. TEST HIGH-RISK LIFESTYLE
  console.log('\n[SCENARIO 2: HIGH-RISK LIFESTYLE]');
  const result2 = await calculateHealthScore(userId, mockMetrics, {
    steps: 3000,
    sleep_hours: 4.5,
    stress_level: 9,
    hydration: 1
  }, {}, mockProfile);
  console.log('Overall Health Index:', result2.overall_index);
  console.log('Top Projections:', result2.projections.slice(0, 3));

  console.log('\n--- SIMULATION COMPLETE ---');
}

runSimulation().catch(console.error);
