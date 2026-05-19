/**
 * GLPFYME Clinical Optimum Ranges
 * These are the 'Peak Performance' zones defined by Dr. Chadha.
 * They are stricter than standard lab reference ranges.
 */

export const OPTIMUM_CONFIG = {
  // Metabolic
  glucose: {
    default: { min: 75, max: 90, unit: 'mg/dL' },
    senior: { min: 80, max: 100, unit: 'mg/dL' }
  },
  hba1c: {
    default: { min: 4.8, max: 5.4, unit: '%' },
    senior: { min: 5.0, max: 5.7, unit: '%' }
  },

  // Lipid
  cholesterol: {
    default: { min: 125, max: 170, unit: 'mg/dL' }
  },
  hdl: {
    male: { min: 50, max: 90, unit: 'mg/dL' },
    female: { min: 60, max: 100, unit: 'mg/dL' }
  },
  ldl: {
    default: { min: 0, max: 100, unit: 'mg/dL' },
    athlete: { min: 0, max: 70, unit: 'mg/dL' }
  },
  triglycerides: {
    default: { min: 0, max: 100, unit: 'mg/dL' }
  },
  vldl: {
    default: { min: 5, max: 30, unit: 'mg/dL' }
  },

  // Liver
  sgot: {
    default: { min: 10, max: 35, unit: 'U/L' }
  },
  sgpt: {
    default: { min: 10, max: 35, unit: 'U/L' }
  },
  ggt: {
    default: { min: 5, max: 30, unit: 'U/L' }
  },
  bilirubin: {
    default: { min: 0.2, max: 1.0, unit: 'mg/dL' }
  },

  // Kidney
  creatinine: {
    male: { min: 0.7, max: 1.2, unit: 'mg/dL' },
    female: { min: 0.6, max: 1.0, unit: 'mg/dL' }
  },
  urea: {
    default: { min: 15, max: 40, unit: 'mg/dL' }
  },
  uric_acid: {
    male: { min: 3.5, max: 6.0, unit: 'mg/dL' },
    female: { min: 2.5, max: 5.0, unit: 'mg/dL' }
  },

  // Nutrients
  calcium: {
    default: { min: 9.0, max: 10.2, unit: 'mg/dL' }
  },
  vitamin_d: {
    default: { min: 40, max: 80, unit: 'ng/mL' },
    athlete: { min: 60, max: 100, unit: 'ng/mL' }
  },
  vitamin_b12: {
    default: { min: 500, max: 900, unit: 'pg/mL' }
  },
  tsh: {
    default: { min: 0.5, max: 2.5, unit: 'mIU/L' },
    senior: { min: 1.0, max: 4.0, unit: 'mIU/L' }
  }
};
