import { supabaseAdmin } from './src/services/supabase.service.js';

async function checkAll() {
  try {
    console.log('Querying all profiles...');
    const { data: profiles, error: pError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, onboarding_completed');

    if (pError) {
      console.error('Profiles error:', pError);
    } else {
      console.log(`Found ${profiles.length} total profiles:`, profiles);
    }

    console.log('\nQuerying all blood_reports...');
    const { data: reports, error: rError } = await supabaseAdmin
      .from('blood_reports')
      .select('*');

    if (rError) {
      console.error('Reports error:', rError);
    } else {
      console.log(`Found ${reports.length} total blood reports:`, reports.map(r => ({
        id: r.id,
        user_id: r.user_id,
        status: r.status,
        created_at: r.created_at
      })));
    }

    console.log('\nQuerying all health_metrics...');
    const { data: metrics, error: mError } = await supabaseAdmin
      .from('health_metrics')
      .select('*');

    if (mError) {
      console.error('Metrics error:', mError);
    } else {
      console.log(`Found ${metrics.length} total health metrics rows:`, metrics.map(m => ({
        id: m.id,
        user_id: m.user_id,
        recorded_at: m.recorded_at
      })));
    }

  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

checkAll();
