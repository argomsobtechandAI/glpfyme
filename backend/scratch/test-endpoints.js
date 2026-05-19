import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function diagnosticRun() {
  const email = 'mallik.era@gmail.com';
  const password = 'DemoPassword123';
  const userId = 'bc534f4d-efa0-48f3-93c1-249ad78c5d77';

  console.log(`🔧 [DIAGNOSTIC]: Updating password for ${email}...`);
  await supabase.auth.admin.updateUserById(userId, { password });

  console.log(`🔐 [DIAGNOSTIC]: Logging in to get valid JWT token...`);
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
  const { data: authData, error: authError } = await client.auth.signInWithPassword({ email, password });

  if (authError) {
    console.error('❌ Login failed:', authError.message);
    return;
  }

  const token = authData.session.access_token;
  console.log(`✅ Token received: ${token.substring(0, 30)}...`);

  const axiosInstance = axios.create({
    baseURL: 'http://localhost:4000/api',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const endpoints = [
    { name: 'GET /consultations/slots', url: '/consultations/slots' },
    { name: 'GET /consultations/my', url: '/consultations/my' },
    { name: 'GET /food-logs', url: '/food-logs' },
    { name: 'GET /vitals/summary/today', url: '/vitals/summary/today' },
    { name: 'GET /vitals/history', url: '/vitals/history' },
    { name: 'GET /blood-reports/my/metrics-history', url: '/blood-reports/my/metrics-history' }
  ];

  for (const ep of endpoints) {
    try {
      console.log(`\nTesting: ${ep.name}...`);
      const response = await axiosInstance.get(ep.url);
      console.log(`👉 Status: ${response.status}`);
      console.log(`👉 Response:`, JSON.stringify(response.data).substring(0, 200));
    } catch (err) {
      console.log(`❌ Error status: ${err.response?.status}`);
      console.log(`❌ Error data:`, err.response?.data);
    }
  }
}

diagnosticRun();
