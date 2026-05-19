import { supabaseAdmin } from '../src/services/supabase.service.js';

async function seedAllPatients() {
  console.log('--- INITIALIZING UNIVERSAL CLINICAL INFILTRATION ---');

  const userIds = ["2c68fdd3-ee75-4a6e-b264-c9ef668a469f","07f40fa4-25ce-48c9-976c-de0704599649","ef494ddd-94ef-48eb-b6ce-bf0c88977cce","4ec2fc4f-21f9-424d-8281-669f93c67010","0b94aebf-1af7-43d3-8623-42c898f8bb3c","b5befede-a417-46c6-8cc1-8b0cc29a26ff"];

  for (const userId of userIds) {
    console.log(`\nInfiltrating Identity: ${userId}...`);

    // 1. Lifestyle Logs (7 Days)
    const lifestyleLogs = [];
    for (let i = 7; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      lifestyleLogs.push({
        user_id: userId,
        steps: 6000 + Math.floor(Math.random() * 5000),
        sleep_hours: 6 + Math.random() * 3,
        stress_level: 3 + Math.floor(Math.random() * 5),
        logged_at: date.toISOString()
      });
    }
    const { error: dError } = await supabaseAdmin.from('lifestyle_logs').delete().eq('user_id', userId);
    if (dError) console.error('Delete Lifestyle Error:', dError);
    const { error: iError } = await supabaseAdmin.from('lifestyle_logs').insert(lifestyleLogs);
    if (iError) console.error('Insert Lifestyle Error:', iError);

    // 2. Food Logs (7 Days)
    const foodLogs = [];
    for (let i = 7; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      foodLogs.push({
        user_id: userId,
        items: { "Oats": "50g", "Chicken": "150g", "Salad": "100g" },
        total_calories: 1700 + Math.floor(Math.random() * 500),
        total_protein: 100 + Math.floor(Math.random() * 40),
        logged_at: date.toISOString()ð
      });
    }
    const { error: dfError } = await supabaseAdmin.from('food_logs').delete().eq('user_id', userId);
    if (dfError) console.error('Delete Food Error:', dfError);
    const { error: ifError } = await supabaseAdmin.from('food_logs').insert(foodLogs);
    if (ifError) console.error('Insert Food Error:', ifError);

    // 3. Clinical Baseline (18 Metrics)
    const metrics = {
      user_id: userId,
      glucose: 95 + Math.floor(Math.random() * 30),
      hba1c: 5.4 + (Math.random() * 1.5),
      ldl: 120 + Math.floor(Math.random() * 40),
      hdl: 35 + Math.floor(Math.random() * 20),
      triglycerides: 140 + Math.floor(Math.random() * 60),
      sgpt: 35 + Math.floor(Math.random() * 20),
      sgot: 30 + Math.floor(Math.random() * 20),
      creatinine: 0.8 + (Math.random() * 0.5),
      uric_acid: 5.5 + (Math.random() * 2.5),
      vitamin_d: 20 + Math.floor(Math.random() * 40),
      vitamin_b12: 250 + Math.floor(Math.random() * 300),
      recorded_at: new Date().toISOString()
    };
    const { error: dmError } = await supabaseAdmin.from('health_metrics').delete().eq('user_id', userId);
    if (dmError) console.error('Delete Metrics Error:', dmError);
    const { error: imError } = await supabaseAdmin.from('health_metrics').insert([metrics]);
    if (imError) console.error('Insert Metrics Error:', imError);

    console.log(`✔ Infiltration Complete for ${userId}`);
  }

  console.log('\n--- UNIVERSAL CLINICAL INFILTRATION COMPLETE ---');
}

seedAllPatients().catch(console.error);
