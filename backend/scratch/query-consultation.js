import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkConsultation() {
  const consultationId = 'b049d5da-3f93-4206-8d31-dc2ba6753a04';
  
  console.log(`🔍 [DIAGNOSTIC]: Querying consultation ID: ${consultationId}...`);
  const { data: consultation, error } = await supabase
    .from('consultations')
    .select('*')
    .eq('id', consultationId)
    .single();

  if (error) {
    console.error('❌ Error fetching consultation:', error.message);
    return;
  }

  console.log('✅ Consultation details:', JSON.stringify(consultation, null, 2));

  console.log('\n🔍 [DIAGNOSTIC]: Querying all profiles to inspect roles...');
  const { data: profiles, error: profError } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name, role');

  if (profError) {
    console.error('❌ Error fetching profiles:', profError.message);
    return;
  }

  console.log('✅ Registered Profiles:');
  console.table(profiles);
}

checkConsultation();
