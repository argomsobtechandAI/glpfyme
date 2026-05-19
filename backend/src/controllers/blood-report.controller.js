import * as aiService from '../services/ai.service.js';
import { supabase } from '../services/supabase.service.js';
import fs from 'fs';
import path from 'path';

const PLAUSIBLE_RANGES = {
  glucose: { min: 20, max: 1000 },
  hba1c: { min: 3, max: 25 },
  cholesterol: { min: 50, max: 800 },
  hdl: { min: 5, max: 200 },
  ldl: { min: 10, max: 600 },
  triglycerides: { min: 10, max: 3000 },
  vldl: { min: 2, max: 500 },
  sgot: { min: 1, max: 5000 },
  sgpt: { min: 1, max: 5000 },
  ggt: { min: 1, max: 5000 },
  bilirubin: { min: 0.1, max: 50 },
  creatinine: { min: 0.1, max: 30 },
  urea: { min: 1, max: 400 },
  uric_acid: { min: 1, max: 25 },
  calcium: { min: 4, max: 20 },
  vitamin_d: { min: 1, max: 300 },
  vitamin_b12: { min: 10, max: 5000 },
  tsh: { min: 0.001, max: 200 }
};

const validateMetrics = (metrics) => {
  const errors = [];
  for (const [key, range] of Object.entries(PLAUSIBLE_RANGES)) {
    const value = parseFloat(metrics[key]);
    if (!isNaN(value)) {
      if (value < range.min || value > range.max) {
        errors.push(`${key.toUpperCase()} value (${value}) is outside biologically plausible range (${range.min}-${range.max}).`);
      }
    }
  }
  return errors;
};

export const analyzeReport = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const cdnUrl = process.env.CDN_URL || 'https://assets.glpfyme.com';
    const relativePath = req.file.path.replace(/^(\.\.\/)?public\//, '').replace(/\\/g, '/');
    const publicUrl = `${cdnUrl}/${relativePath}`;

    // Fetch profile for patient name validation
    const { data: profile } = await supabase
      .from('profiles')
      .select('first_name, last_name')
      .eq('id', req.user.id)
      .single();

    const expectedName = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : '';

    // 1. Analyze with AI
    const analysisResult = await aiService.analyzeBloodReport(filePath, expectedName);

    // Check for Quality Error
    if (analysisResult.error === 'INSUFFICIENT_QUALITY') {
      fs.unlinkSync(filePath);
      return res.status(400).json({
        success: false,
        message: analysisResult.message || 'Analysis failed: poor quality.',
        error_code: 'INSUFFICIENT_QUALITY'
      });
    }

    // 2. Perform fuzzy patient name mismatch validation
    const patientName = analysisResult.patient_name;
    let nameMismatch = false;

    if (patientName && expectedName) {
      const cleanParts = (name) => name.toLowerCase()
        .replace(/[^a-z\s]/g, '')
        .split(/\s+/)
        .filter(part => part.length > 2 && part !== 'mr' && part !== 'mrs' && part !== 'ms' && part !== 'dr');

      const expectedParts = cleanParts(expectedName);
      const extractedParts = cleanParts(patientName);

      // Check if they share at least one core name part (e.g., "Vineet" or "Chada")
      const hasSharedPart = expectedParts.some(ep => 
        extractedParts.some(extp => extp.includes(ep) || ep.includes(extp))
      );

      if (!hasSharedPart) {
        nameMismatch = true;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        analysisResult,
        fileUrl: publicUrl,
        tempFileName: req.file.filename,
        nameMismatch,
        expectedName,
        extractedName: patientName || 'Unknown Patient'
      },
    });
  } catch (error) {
    next(error);
  }
};

export const confirmReport = async (req, res, next) => {
  try {
    const { analysisResult, fileUrl } = req.body;
    const userId = req.user.id;

    // 1. Save to Supabase (Blood Reports)
    const { data: report, error } = await supabase
      .from('blood_reports')
      .insert([
        {
          user_id: userId,
          file_url: fileUrl,
          analysis_result: analysisResult,
          status: 'processed',
        },
      ])
      .select()
      .single();

    if (error) return next(error);

    // 2. Map AI results to structured health_metrics table
    const units = {};
    const statusLabels = {};

    const extractMetric = (category, name, targetKey) => {
      const catData = analysisResult[category] || analysisResult[category.toLowerCase()] || analysisResult[category.toUpperCase()];
      if (!catData) return null;

      const data = catData[name] || 
                   catData[name.toLowerCase()] || 
                   catData[name.toUpperCase()] || 
                   catData[name.replace(' ', '')] || 
                   catData[name.replace(' ', '').toLowerCase()];

      if (data) {
        units[targetKey] = data.unit;
        statusLabels[targetKey] = data.status;
        const val = parseFloat(data.value);
        return isNaN(val) ? null : val;
      }
      return null;
    };

    const parsedDate = analysisResult.report_date ? new Date(analysisResult.report_date) : null;
    const recordedAt = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : new Date();

    const metrics = {
      user_id: userId,
      report_id: report.id,
      glucose: extractMetric('Metabolic', 'Glucose', 'glucose'),
      hba1c: extractMetric('Metabolic', 'HbA1c', 'hba1c'),
      cholesterol: extractMetric('Lipid', 'Cholesterol', 'cholesterol'),
      hdl: extractMetric('Lipid', 'HDL', 'hdl'),
      ldl: extractMetric('Lipid', 'LDL', 'ldl'),
      triglycerides: extractMetric('Lipid', 'Triglycerides', 'triglycerides'),
      vldl: extractMetric('Lipid', 'VLDL', 'vldl'),
      sgot: extractMetric('Liver', 'SGOT', 'sgot'),
      sgpt: extractMetric('Liver', 'SGPT', 'sgpt'),
      ggt: extractMetric('Liver', 'GGT', 'ggt'),
      bilirubin: extractMetric('Liver', 'Bilirubin', 'bilirubin'),
      creatinine: extractMetric('Kidney', 'Creatinine', 'creatinine'),
      urea: extractMetric('Kidney', 'Urea', 'urea'),
      uric_acid: extractMetric('Kidney', 'Uric Acid', 'uric_acid'),
      calcium: extractMetric('Nutrients', 'Calcium', 'calcium'),
      vitamin_d: extractMetric('Nutrients', 'Vitamin D', 'vitamin_d'),
      vitamin_b12: extractMetric('Nutrients', 'Vitamin B12', 'vitamin_b12'),
      tsh: extractMetric('Nutrients', 'TSH', 'tsh'),
      units: units,
      status_labels: statusLabels,
      recorded_at: recordedAt
    };

    // --- CRITICAL VALIDATION ---
    const validationErrors = validateMetrics(metrics);
    if (validationErrors.length > 0) {
      // Rollback blood_report record (optional but cleaner)
      await supabase.from('blood_reports').delete().eq('id', report.id);
      return res.status(422).json({
        success: false,
        message: 'Medical validation failed. Extracted data is biologically impossible.',
        errors: validationErrors
      });
    }

    await supabase.from('health_metrics').insert([metrics]);

    // --- ONBOARDING PERSISTENCE ---
    // Update profile to mark onboarding as completed
    await supabase
      .from('profiles')
      .update({ onboarding_completed: true })
      .eq('id', userId);

    // 3. Trigger Health Score Calculation
    const { calculateHealthScore } = await import('../services/prediction.service.js');
    const scoreData = await calculateHealthScore(userId, metrics);

    await supabase.from('health_score_logs').insert([{
      user_id: userId,
      overall_index: scoreData.overall_index,
      pillar_scores: scoreData.pillar_scores,
      lifestyle_impact: scoreData.lifestyle_impact
    }]);

    res.status(201).json({
      success: true,
      message: 'Data persisted to Supabase successfully',
      data: {
        report,
        health_score: scoreData.overall_index
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyReports = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('blood_reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getEligibility = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data: latestReport, error } = await supabase
      .from('blood_reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') return next(error);

    if (!latestReport) {
      return res.status(200).json({
        success: true,
        eligibility: 'pending_upload',
        message: 'No blood report found. Please upload one to check eligibility.',
      });
    }

    // Eligibility logic based on analysis result
    // This is a placeholder for the actual medical logic
    const isEligible = latestReport.analysis_result.is_eligible !== false;

    res.status(200).json({
      success: true,
      eligibility: isEligible ? 'eligible' : 'not_eligible',
      analysis: latestReport.analysis_result,
    });
  } catch (error) {
    next(error);
  }
};

export const getHealthMetricsHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('health_metrics')
      .select('*')
      .eq('user_id', userId)
      .order('recorded_at', { ascending: true }); // chronological order for charts

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Health metrics history retrieved successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteReport = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { reportId } = req.params;

    // Fetch the report URL first to clean up physical storage on VPS
    const { data: report } = await supabase
      .from('blood_reports')
      .select('file_url')
      .eq('id', reportId)
      .eq('user_id', userId)
      .single();

    if (report && report.file_url) {
      const urlParts = report.file_url.split('/users/');
      if (urlParts.length > 1) {
        const relativePath = 'users/' + urlParts[1];
        const absolutePath = path.join(process.cwd(), 'public', relativePath);
        if (fs.existsSync(absolutePath)) {
          fs.unlinkSync(absolutePath);
          console.log(`🗑️ [VPS STORAGE CLEANUP]: Physically deleted blood report: ${absolutePath}`);
        }
      }
    }

    // 1. Delete associated health metrics first
    await supabase
      .from('health_metrics')
      .delete()
      .eq('report_id', reportId)
      .eq('user_id', userId);

    // 2. Delete the blood report itself
    const { error } = await supabase
      .from('blood_reports')
      .delete()
      .eq('id', reportId)
      .eq('user_id', userId);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Report and associated metrics physically deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
