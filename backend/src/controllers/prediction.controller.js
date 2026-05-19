import * as predictionService from '../services/prediction.service.js';
import { supabase } from '../services/supabase.service.js';

export const getHealthSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // 1. Fetch latest biomarkers
    const { data: metrics } = await supabase
      .from('health_metrics')
      .select('*')
      .eq('user_id', userId)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .single();

    if (!metrics) {
      return res.status(200).json({ success: true, message: 'No metrics found yet', data: null });
    }

    // 2. Fetch recent lifestyle data (last 7 days)
    const { data: lifestyle } = await supabase
      .from('lifestyle_logs')
      .select('steps, sleep_hours, stress_level')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(7);

    const avgLifestyle = {
      steps: lifestyle?.reduce((acc, curr) => acc + (curr.steps || 0), 0) / (lifestyle?.length || 1),
      sleep_hours: lifestyle?.reduce((acc, curr) => acc + (curr.sleep_hours || 0), 0) / (lifestyle?.length || 1),
      stress_level: lifestyle?.reduce((acc, curr) => acc + (curr.stress_level || 0), 0) / (lifestyle?.length || 1),
    };

    // 3. Calculate Score
    const summary = await predictionService.calculateHealthScore(userId, metrics, avgLifestyle);

    // 4. Save to logs for history
    await supabase.from('health_score_logs').insert([{
      user_id: userId,
      overall_index: summary.overall_index,
      pillar_scores: summary.pillar_scores,
      lifestyle_impact: summary.lifestyle_impact
    }]);

    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    next(error);
  }
};

export const getTrends = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('health_score_logs')
      .select('*')
      .eq('user_id', userId)
      .order('calculated_at', { ascending: true });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};
