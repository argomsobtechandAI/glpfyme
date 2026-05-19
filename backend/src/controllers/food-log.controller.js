import * as aiService from '../services/ai.service.js';
import { supabase } from '../services/supabase.service.js';

export const analyzeFood = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image uploaded' });
    }

    const filePath = req.file.path;
    const analysisResult = await aiService.analyzeFoodPhoto(filePath);
    const cdnUrl = process.env.CDN_URL || 'https://assets.glpfyme.com';
    const relativePath = req.file.path.replace(/^(\.\.\/)?public\//, '').replace(/\\/g, '/');
    const publicUrl = `${cdnUrl}/${relativePath}`;

    console.log('📸 [BACKEND UPLOAD STATUS]:');
    console.log(`   - Saved Locally At: ${filePath}`);
    console.log(`   - File Mimetype:    ${req.file.mimetype}`);
    console.log(`   - Public CDN URL:   ${publicUrl}`);

    res.status(200).json({
      success: true,
      message: 'Food analysis successful',
      data: {
        ...analysisResult,
        photoUrl: publicUrl
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createFoodLog = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { items, totalCalories, totalMacros, totalMicronutrients, mealType, date, portionFactor = 1.0, photoUrl, imageUrl } = req.body;

    // Apply portion factor securely in backend
    const adjustedTotalCalories = Math.round(totalCalories * portionFactor);
    const adjustedTotalMacros = {
      protein: Math.round(totalMacros.protein * portionFactor),
      carbs: Math.round(totalMacros.carbs * portionFactor),
      fats: Math.round(totalMacros.fats * portionFactor),
    };
    
    const adjustedMicronutrients = {};
    if (totalMicronutrients) {
      for (const [key, val] of Object.entries(totalMicronutrients)) {
        adjustedMicronutrients[key] = Math.round(val * portionFactor * 10) / 10;
      }
    }

    const adjustedItems = items.map(item => ({
      ...item,
      calories: Math.round(item.calories * portionFactor),
      protein: item.protein ? Math.round(item.protein * portionFactor) : undefined,
      carbs: item.carbs ? Math.round(item.carbs * portionFactor) : undefined,
      fats: item.fats ? Math.round(item.fats * portionFactor) : undefined,
    }));

    const { data, error } = await supabase
      .from('food_logs')
      .insert([
        {
          user_id: userId,
          items: adjustedItems,
          total_calories: adjustedTotalCalories,
          total_macros: adjustedTotalMacros,
          total_micronutrients: adjustedMicronutrients,
          meal_type: mealType,
          logged_at: date || new Date().toISOString(),
          image_url: photoUrl || imageUrl || req.body.image_url || null,
        },
      ])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({
      success: true,
      message: 'Food log saved successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLogs = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { date } = req.query;

    let query = supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', userId);

    if (date) {
      query = query.gte('logged_at', `${date}T00:00:00Z`).lte('logged_at', `${date}T23:59:59Z`);
    }

    const { data, error } = await query.order('logged_at', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getDailySummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('food_logs')
      .select('total_calories, total_macros, total_micronutrients')
      .eq('user_id', userId)
      .gte('logged_at', `${targetDate}T00:00:00Z`)
      .lte('logged_at', `${targetDate}T23:59:59Z`);

    if (error) return next(error);

    const summary = data.reduce((acc, log) => {
      acc.calories += log.total_calories || 0;
      acc.protein += log.total_macros?.protein || 0;
      acc.carbs += log.total_macros?.carbs || 0;
      acc.fats += log.total_macros?.fats || 0;

      if (log.total_micronutrients) {
        for (const [key, val] of Object.entries(log.total_micronutrients)) {
          acc.micronutrients[key] = (acc.micronutrients[key] || 0) + val;
        }
      }
      return acc;
    }, { calories: 0, protein: 0, carbs: 0, fats: 0, micronutrients: {} });

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};
