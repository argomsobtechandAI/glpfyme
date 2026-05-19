import { supabaseAdmin } from '../src/services/supabase.service.js';

async function seedNutritionData() {
  console.log('--- INITIALIZING NUTRITIONAL DATA INFILTRATION ---');

  const userIds = [
    '2c68fdd3-ee75-4a6e-b264-c9ef668a469f', // Amit
    '0b94aebf-1af7-43d3-8623-42c898f8bb3c', // Sanjay Gupta
    '4ec2fc4f-21f9-424d-8281-669f93c67010'  // Rahul Verma
  ];

  for (const userId of userIds) {
    const foodLogs = [];
    for (let i = 7; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      foodLogs.push({
        user_id: userId,
        items: {
          "Oats": "50g",
          "Walnuts": "20g",
          "Blueberries": "30g",
          "Grilled Salmon": "150g",
          "Steamed Spinach": "100g",
          "Greek Yogurt": "120g"
        },
        total_calories: 1800 + Math.floor(Math.random() * 400),
        total_protein: 120 + Math.floor(Math.random() * 30),
        total_carbs: 180 + Math.floor(Math.random() * 40),
        total_fats: 60 + Math.floor(Math.random() * 20),
        logged_at: date.toISOString()
      });
    }

    // Clean existing and insert new
    await supabaseAdmin.from('food_logs').delete().eq('user_id', userId);
    await supabaseAdmin.from('food_logs').insert(foodLogs);
    console.log(`✔ Nutritional Logs Injected for User: ${userId}`);
  }

  console.log('\n--- NUTRITIONAL DATA INFILTRATION COMPLETE ---');
}

seedNutritionData().catch(console.error);
