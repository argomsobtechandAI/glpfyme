import { supabase } from '../services/supabase.service.js';

export const logHydration = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { amount } = req.body; // in Liters

    const { data, error } = await supabase
      .from('hydration_logs')
      .insert([{ user_id: userId, amount_liters: amount }])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const logWeight = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { weight } = req.body; // in kg

    const { data, error } = await supabase
      .from('weight_logs')
      .insert([{ user_id: userId, weight_kg: weight }])
      .select()
      .single();

    if (error) return next(error);

    // Also update the weight in the profiles table for real-time BMI/Metabolic stats
    await supabase.from('profiles').update({ weight }).eq('id', userId);

    res.status(201).json({
      success: true,
      data: {
        ...data,
        weight: data.weight_kg
      }
    });
  } catch (error) {
    next(error);
  }
};

export const logSleep = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { hours, quality } = req.body;

    const { data, error } = await supabase
      .from('sleep_logs')
      .insert([{ user_id: userId, hours_slept: hours, quality }])
      .select()
      .single();

    if (error) return next(error);

    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getDailyVitalsSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    // Fetch Water
    const { data: waterData } = await supabase
      .from('hydration_logs')
      .select('amount_liters')
      .eq('user_id', userId)
      .gte('logged_at', `${targetDate}T00:00:00Z`)
      .lte('logged_at', `${targetDate}T23:59:59Z`);

    // Fetch Weight (latest for the day)
    const { data: weightData } = await supabase
      .from('weight_logs')
      .select('weight_kg')
      .eq('user_id', userId)
      .gte('logged_at', `${targetDate}T00:00:00Z`)
      .lte('logged_at', `${targetDate}T23:59:59Z`)
      .order('logged_at', { ascending: false })
      .limit(1);

    // Fetch Steps (latest today's steps logged in lifestyle_logs)
    const { data: stepsData } = await supabase
      .from('lifestyle_logs')
      .select('steps')
      .eq('user_id', userId)
      .gte('logged_at', `${targetDate}T00:00:00Z`)
      .lte('logged_at', `${targetDate}T23:59:59Z`)
      .order('logged_at', { ascending: false })
      .limit(1);

    // Fetch Sleep (today's cumulative sleep hours from sleep_logs)
    const { data: sleepData } = await supabase
      .from('sleep_logs')
      .select('hours_slept')
      .eq('user_id', userId)
      .gte('logged_at', `${targetDate}T00:00:00Z`)
      .lte('logged_at', `${targetDate}T23:59:59Z`);

    const totalWater = waterData?.reduce((sum, log) => sum + Number(log.amount_liters), 0) || 0;
    const currentWeight = weightData?.[0]?.weight_kg || null;
    const currentSteps = stepsData?.[0]?.steps || 0;
    const totalSleep = sleepData?.reduce((sum, log) => sum + Number(log.hours_slept), 0) || 0;

    res.status(200).json({
      success: true,
      data: {
        water: totalWater,
        weight: currentWeight,
        weight_kg: currentWeight,
        steps: currentSteps,
        sleep: totalSleep,
      }
    });
  } catch (error) {
    next(error);
  }
};

export const logSteps = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { steps } = req.body;
    const targetDate = new Date().toISOString().split('T')[0];

    // Check if step logs exist for today (fetch all to detect and prune duplicates)
    const { data: existingLogs, error: fetchError } = await supabase
      .from('lifestyle_logs')
      .select('id')
      .eq('user_id', userId)
      .gte('logged_at', `${targetDate}T00:00:00Z`)
      .lte('logged_at', `${targetDate}T23:59:59Z`)
      .order('logged_at', { ascending: false });

    if (fetchError) return next(fetchError);

    let result;
    if (existingLogs && existingLogs.length > 0) {
      // Update the latest log
      const { data, error } = await supabase
        .from('lifestyle_logs')
        .update({ steps, source: 'sensor' })
        .eq('id', existingLogs[0].id)
        .select()
        .single();
      if (error) return next(error);
      result = data;

      // Self-healing: Prune any duplicate rows for today
      if (existingLogs.length > 1) {
        const duplicateIds = existingLogs.slice(1).map(log => log.id);
        await supabase
          .from('lifestyle_logs')
          .delete()
          .in('id', duplicateIds);
        console.log(`🧹 [SELF-HEALING]: Pruned ${duplicateIds.length} duplicate step logs for user ${userId}`);
      }
    } else {
      // Insert new steps row for today, normalized to start of day
      const { data, error } = await supabase
        .from('lifestyle_logs')
        .insert([{ user_id: userId, steps, source: 'sensor', logged_at: `${targetDate}T00:00:00.000Z` }])
        .select()
        .single();
      if (error) return next(error);
      result = data;
    }

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getWeightHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 30 } = req.query;

    const { data, error } = await supabase
      .from('weight_logs')
      .select('weight_kg, logged_at')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(limit);

    if (error) return next(error);

    const formattedData = data.map(item => ({
      ...item,
      weight: item.weight_kg
    }));

    res.status(200).json({ success: true, data: formattedData });
  } catch (error) {
    next(error);
  }
};

export const getVitalsHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Generate last 7 days dates in local/UTC YYYY-MM-DD
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }
    
    const startDate = dates[0];
    const endDate = dates[dates.length - 1];

    // Fetch water logs
    const { data: waterLogs } = await supabase
      .from('hydration_logs')
      .select('amount_liters, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', `${startDate}T00:00:00Z`)
      .lte('logged_at', `${endDate}T23:59:59Z`);

    // Fetch weight logs
    const { data: weightLogs } = await supabase
      .from('weight_logs')
      .select('weight_kg, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', `${startDate}T00:00:00Z`)
      .lte('logged_at', `${endDate}T23:59:59Z`)
      .order('logged_at', { ascending: true });

    // Fetch steps logs
    const { data: stepsLogs } = await supabase
      .from('lifestyle_logs')
      .select('steps, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', `${startDate}T00:00:00Z`)
      .lte('logged_at', `${endDate}T23:59:59Z`);

    // Fetch sleep logs
    const { data: sleepLogs } = await supabase
      .from('sleep_logs')
      .select('hours_slept, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', `${startDate}T00:00:00Z`)
      .lte('logged_at', `${endDate}T23:59:59Z`);

    // Fetch calories logs
    const { data: foodLogs } = await supabase
      .from('food_logs')
      .select('total_calories, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', `${startDate}T00:00:00Z`)
      .lte('logged_at', `${endDate}T23:59:59Z`);

    // Helper to get local date string YYYY-MM-DD from logged_at
    const getDateStr = (loggedAt) => {
      return new Date(loggedAt).toISOString().split('T')[0];
    };

    let lastKnownWeight = 0;

    // Query if there is a weight log BEFORE our 7-day window to use as a baseline
    const { data: prePeriodWeight } = await supabase
      .from('weight_logs')
      .select('weight_kg')
      .eq('user_id', userId)
      .lt('logged_at', `${startDate}T00:00:00Z`)
      .order('logged_at', { ascending: false })
      .limit(1);

    if (prePeriodWeight && prePeriodWeight.length > 0) {
      lastKnownWeight = Number(prePeriodWeight[0].weight_kg);
    }

    const aggregated = dates.map(date => {
      // 1. Water sum
      const dayWater = waterLogs
        ?.filter(log => getDateStr(log.logged_at) === date)
        ?.reduce((sum, log) => sum + Number(log.amount_liters), 0) || 0;

      // 2. Weight latest
      const dayWeightLogs = weightLogs?.filter(log => getDateStr(log.logged_at) === date);
      if (dayWeightLogs && dayWeightLogs.length > 0) {
        lastKnownWeight = Number(dayWeightLogs[dayWeightLogs.length - 1].weight_kg);
      }
      const dayWeight = lastKnownWeight;

      // 3. Steps latest
      const dayStepsLogs = stepsLogs?.filter(log => getDateStr(log.logged_at) === date);
      const daySteps = dayStepsLogs && dayStepsLogs.length > 0 
        ? Number(dayStepsLogs[dayStepsLogs.length - 1].steps) 
        : 0;

      // 4. Sleep sum
      const daySleep = sleepLogs
        ?.filter(log => getDateStr(log.logged_at) === date)
        ?.reduce((sum, log) => sum + Number(log.hours_slept), 0) || 0;

      // 5. Calories sum
      const dayCalories = foodLogs
        ?.filter(log => getDateStr(log.logged_at) === date)
        ?.reduce((sum, log) => sum + Number(log.total_calories), 0) || 0;

      return {
        date,
        water: dayWater,
        weight: dayWeight,
        steps: daySteps,
        sleep: daySleep,
        calories: dayCalories
      };
    });

    res.status(200).json({
      success: true,
      data: aggregated
    });
  } catch (error) {
    next(error);
  }
};
