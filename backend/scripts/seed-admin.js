import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function promoteToAdmin() {
  const email = process.argv[2] || 'admin@glpfyme.com';
  const password = process.argv[3] || 'Admin@12345';

  console.log(`🚀 Clinical Promotion starting for: ${email}...`);

  // 1. Try to find existing user
  const { data: users, error: findError } = await supabase.auth.admin.listUsers();
  const existingUser = users?.users?.find(u => u.email === email);

  let userId;

  if (existingUser) {
    console.log('ℹ️ User found in Auth. Promoting to Admin...');
    userId = existingUser.id;
  } else {
    console.log('🆕 User not found. Creating new Admin account...');
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name: 'Super', last_name: 'Admin' }
    });

    if (authError) {
      return console.error('❌ Error creating user:', authError.message);
    }
    userId = authUser.user.id;
  }

  // 2. Ensure Profile exists and set as Admin
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({ 
      id: userId, 
      email: email,
      role: 'admin',
      first_name: 'Clinical',
      last_name: 'Administrator'
    }, { onConflict: 'id' });

  if (profileError) {
    return console.error('❌ Error updating profile role:', profileError.message);
  }

  console.log('✅ Success! Account is now an Admin.');
  console.log(`📧 User: ${email}`);
  console.log('--------------------------------------------');
}

promoteToAdmin();
