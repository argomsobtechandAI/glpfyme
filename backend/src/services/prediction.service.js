/**
 * GLPFYME Prediction Engine
 * Implements Dr. Chadha's Health Scoring Algorithm with Personalized Overrides
 */
import { supabase } from './supabase.service.js';
import { OPTIMUM_CONFIG } from '../config/optimum-ranges.js';

export const calculateHealthScore = async (userId, metrics, lifestyle = {}, nutrition = {}, existingProfile = null, days = 0) => {
  // 1. Get user profile for Age/Gender/Overrides
  let profile = existingProfile;
  
  if (!profile) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    profile = data;
  }

  const userAge = profile.dob ? calculateAge(profile.dob) : 35; 
  const userGender = profile.gender?.toLowerCase() || 'male';
  const customTargets = profile.custom_health_targets || {};
  const tags = profile.clinical_tags || [];

  // Helper for internal scoring
  const computeScores = (currentMetrics) => {
    const getRange = (metricName) => {
      const config = OPTIMUM_CONFIG[metricName];
      if (!config) return { min: 0, max: 1000 };
      if (customTargets[metricName]) return customTargets[metricName];
      if (userAge > 60 && config.senior) return config.senior;
      if (tags.includes('athlete') && config.athlete) return config.athlete;
      if (config[userGender]) return config[userGender];
      return config.default;
    };

    const pillarScores = {
      metabolic: calculateMetabolicScore(currentMetrics, getRange),
      lipid: calculateLipidScore(currentMetrics, getRange),
      liver: calculateLiverScore(currentMetrics, getRange),
      kidney: calculateKidneyScore(currentMetrics, getRange),
      nutrients: calculateNutrientScore(currentMetrics, nutrition, getRange),
    };

    const lifestyleImpact = calculateLifestyleMatrix(lifestyle);
    const riskDeduction = calculateSystemicRiskDeduction(pillarScores);
    
    let overallIndex = aggregateOverallIndex(pillarScores);
    overallIndex = Math.min(100, Math.max(0, overallIndex + lifestyleImpact - riskDeduction));

    return { overallIndex, pillarScores, lifestyleImpact, riskDeduction };
  };

  // Initial Current Score
  const current = computeScores(metrics);

  // If days is requested (Projection Mode), calculate future state
  if (days > 0) {
    const projections = generateGranularProjections(metrics, lifestyle, days);
    
    // Map projections back to metrics format for re-scoring
    const projectedMetrics = { ...metrics };
    projections.forEach(p => {
      const key = p.metric_name.toLowerCase().replace(' ', '_');
      projectedMetrics[key] = p.predicted_value;
    });

    // Re-score based on projected values
    const projected = computeScores(projectedMetrics);

    return {
      overall_index: Math.round(projected.overallIndex),
      pillar_scores: projected.pillarScores,
      lifestyle_impact: projected.lifestyleImpact,
      risk_deduction: projected.riskDeduction,
      projections: projections,
      insights: generateInsights(projectedMetrics, lifestyle, projected.pillarScores)
    };
  }

  return {
    overall_index: Math.round(current.overallIndex),
    pillar_scores: current.pillarScores,
    lifestyle_impact: current.lifestyleImpact,
    risk_deduction: current.riskDeduction,
    projections: generateGranularProjections(metrics, lifestyle, 90),
    insights: generateInsights(metrics, lifestyle, current.pillarScores)
  };
};

const aggregateOverallIndex = (scores) => {
  return (
    scores.metabolic * 0.30 + 
    scores.lipid * 0.25 + 
    scores.liver * 0.15 + 
    scores.kidney * 0.15 + 
    scores.nutrients * 0.15
  );
};

const calculateLifestyleMatrix = (logs) => {
  let impact = 0;
  if (!logs) return 0;

  // Activity Bonus/Penalty
  if (logs.steps >= 8000) impact += 5;
  else if (logs.steps < 4000) impact -= 5;

  // Recovery Resilience
  if (logs.sleep_hours >= 7.5) impact += 5;
  else if (logs.sleep_hours < 5) impact -= 10;

  // Autonomic Stress Load
  if (logs.stress_level >= 8) impact -= 10;
  else if (logs.stress_level <= 3) impact += 5;

  return impact;
};

const calculateSystemicRiskDeduction = (scores) => {
  let deduction = 0;
  
  // Metabolic Syndrome Escalation (Glucose + Lipids)
  if (scores.metabolic < 70 && scores.lipid < 70) {
    deduction += 15; // Systemic risk multiplier
  }

  // Hepatic-Lipid Link (Fatty Liver Indicator)
  if (scores.liver < 75 && scores.lipid < 65) {
    deduction += 10;
  }

  return deduction;
};

const calculateAge = (dob) => {
  const birthDate = new Date(dob);
  const difference = Date.now() - birthDate.getTime();
  return Math.floor(difference / (1000 * 60 * 60 * 24 * 365.25));
};

const calculatePillar = (params) => {
  let deductions = 0;
  params.forEach(({ val, range }) => {
    if (val === null || val === undefined) return;
    if (val > range.max) deductions += 20;
    if (val < range.min) deductions += 15;
  });
  return Math.max(0, 100 - deductions);
};

const calculateMetabolicScore = (m, getRange) => {
  return calculatePillar([
    { val: m.glucose, range: getRange('glucose') },
    { val: m.hba1c, range: getRange('hba1c') }
  ]);
};

const calculateLipidScore = (m, getRange) => {
  return calculatePillar([
    { val: m.ldl, range: getRange('ldl') },
    { val: m.triglycerides, range: getRange('triglycerides') },
    { val: m.hdl, range: getRange('hdl') }
  ]);
};

const calculateLiverScore = (m, getRange) => {
  return calculatePillar([
    { val: m.sgpt, range: getRange('sgpt') },
    { val: m.sgot, range: getRange('sgot') },
    { val: m.bilirubin, range: getRange('bilirubin') }
  ]);
};

const calculateKidneyScore = (m, getRange) => {
  return calculatePillar([
    { val: m.creatinine, range: getRange('creatinine') },
    { val: m.uric_acid, range: getRange('uric_acid') }
  ]);
};

// Clinical-Lifestyle Correlation Matrix with Biological Polarities
const CORRELATION_MAP = {
  glucose: { lifestyle: ['steps', 'sleep_hours', 'stress_level'], weight: 0.4, direction: -1 }, // -1 means Lower is Better
  hba1c: { lifestyle: ['steps', 'sleep_hours'], weight: 0.5, direction: -1 },
  ldl: { lifestyle: ['steps', 'nutrition_score'], weight: 0.3, direction: -1 },
  triglycerides: { lifestyle: ['steps', 'alcohol_intake'], weight: 0.6, direction: -1 },
  sgpt: { lifestyle: ['nutrition_score', 'alcohol_intake'], weight: 0.4, direction: -1 },
  uric_acid: { lifestyle: ['hydration', 'nutrition_score'], weight: 0.5, direction: -1 },
  creatinine: { lifestyle: ['hydration'], weight: 0.7, direction: -1 },
  vitamin_d: { lifestyle: ['sunlight_exposure'], weight: 0.8, direction: 1 }, // +1 means Higher is Better
};

export const generateGranularProjections = (currentMetrics, lifestyleLogs, days = 90) => {
  const projections = [];
  
  // Time Scaling Factor: Baseline is 90 days. 
  // We scale the impact linearly with a slight exponential curve for long-term habits.
  const timeScale = days / 90;
  const compoundingFactor = days > 180 ? 1.2 : 1.0; 

  Object.keys(currentMetrics).forEach(metric => {
    if (CORRELATION_MAP[metric]) {
      const { lifestyle, weight, direction } = CORRELATION_MAP[metric];
      const currentValue = parseFloat(currentMetrics[metric]);
      
      if (!isNaN(currentValue)) {
        // Calculate Lifestyle Vector (-1 to +1)
        let lifestyleVector = 0;
        lifestyle.forEach(factor => {
          if (factor === 'steps') lifestyleVector += (lifestyleLogs.steps > 8000 ? 0.1 : -0.15);
          if (factor === 'sleep_hours') lifestyleVector += (lifestyleLogs.sleep_hours > 7.5 ? 0.1 : -0.25);
          if (factor === 'stress_level') lifestyleVector += (lifestyleLogs.stress_level > 7 ? -0.3 : 0.1);
          if (factor === 'hydration') lifestyleVector += (lifestyleLogs.hydration > 2 ? 0.1 : -0.15);
        });

        // Temporal Projection Formula with Compounding
        const impactMagnitude = (lifestyleVector * direction) * weight * timeScale * compoundingFactor;
        const predictedValue = currentValue + (currentValue * impactMagnitude);
        
        projections.push({
          metric_name: metric.toUpperCase().replace('_', ' '),
          current_value: currentValue,
          predicted_value: Number(predictedValue.toFixed(1)),
          confidence_score: Math.max(0.6, 0.9 - (days / 1000)),
          insight_text: lifestyleVector < 0 
            ? `Adverse ${metric} trend projected for the next ${days} days.` 
            : `Stable ${metric} maintenance projected for the next ${days} days.`
        });
      }
    }
  });

  return projections;
};

const calculateNutrientScore = (m, n, getRange) => {
  const score = calculatePillar([
    { val: m.vitamin_d, range: getRange('vitamin_d') },
    { val: m.vitamin_b12, range: getRange('vitamin_b12') },
    { val: m.calcium, range: getRange('calcium') }
  ]);
  
  // Factor in protein from food logs if available
  const proteinBonus = (n.avg_protein > 60) ? 5 : (n.avg_protein < 40 ? -10 : 0);
  return Math.max(0, Math.min(100, score + proteinBonus));
};

const generateInsights = (metrics, lifestyle, scores) => {
  const insights = [];

  if (scores.nutrients < 60) {
    insights.push({
      type: 'critical',
      title: 'Nutrient Depletion Alert',
      text: 'Low Vitamin levels detected. This is a primary driver of fatigue and skin quality issues.'
    });
  }

  if (lifestyle.stress_level > 8) {
    insights.push({
      type: 'warning',
      title: 'Stress Impact',
      text: 'High stress is suppressing your recovery markers.'
    });
  }

  return insights;
};

export const predictFutureTrend = (history, metricName) => {
  if (history.length < 2) return null;
  const latest = history[0][metricName];
  const previous = history[1][metricName];
  const diff = latest - previous;
  return {
    metric: metricName,
    current: latest,
    predicted_next_90_days: latest + (diff * 1.5),
    trend: diff > 0 ? 'increasing' : 'decreasing'
  };
};
