import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { updateProfileTargets } from '../store/slices/authSlice';
import { api } from '../services/api';
import { Settings, Sparkles, CheckCircle, Scale, Flame, Droplet, Footprints, Moon } from 'lucide-react';

export const Profile = () => {
  const dispatch = useDispatch();
  const { profile } = useSelector((state) => state.auth);

  // Form states loaded from Redux profile
  const [targetWeight, setTargetWeight] = useState(profile.target_weight);
  const [caloriesTarget, setCaloriesTarget] = useState(profile.daily_calories_target);
  const [waterTarget, setWaterTarget] = useState(profile.daily_water_target);
  const [stepsTarget, setStepsTarget] = useState(profile.daily_steps_target);
  const [sleepTarget, setSleepTarget] = useState(profile.daily_sleep_target);
  
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const targets = {
      target_weight: parseFloat(targetWeight),
      daily_calories_target: parseInt(caloriesTarget),
      daily_water_target: parseInt(waterTarget),
      daily_steps_target: parseInt(stepsTarget),
      daily_sleep_target: parseFloat(sleepTarget),
    };

    dispatch(updateProfileTargets(targets));

    try {
      await api.user.updateProfile({
        custom_health_targets: targets
      });
    } catch (err) {
      console.warn('Backend target update failed, targets preserved locally.');
    }

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div style={styles.container}>
      <div className="page-header">
        <div className="page-title">
          <h1>Wellness Goals Settings</h1>
          <p>Configure personal goals for hydration, daily activity, and sleep monitoring.</p>
        </div>
      </div>

      <div style={styles.grid}>
        <div className="glass-panel" style={styles.formPanel}>
          <div style={styles.panelHeader}>
            <Settings size={18} color="var(--primary)" />
            <h3 style={styles.panelTitle}>Personal Targets Logger</h3>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            {saveSuccess && (
              <div style={styles.successMessage}>
                <CheckCircle size={16} />
                <span>Wellness goals saved successfully!</span>
              </div>
            )}

            <div style={styles.formGrid}>
              <div className="form-group">
                <label className="form-label" htmlFor="tgtWeight">
                  <div style={styles.labelRow}><Scale size={14} /> <span>Target Weight (kg)</span></div>
                </label>
                <input
                  id="tgtWeight"
                  type="number"
                  step="0.1"
                  className="form-input"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="tgtCalories">
                  <div style={styles.labelRow}><Flame size={14} /> <span>Daily Calorie Target (kcal)</span></div>
                </label>
                <input
                  id="tgtCalories"
                  type="number"
                  className="form-input"
                  value={caloriesTarget}
                  onChange={(e) => setCaloriesTarget(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="tgtWater">
                  <div style={styles.labelRow}><Droplet size={14} /> <span>Daily Water Target (ml)</span></div>
                </label>
                <input
                  id="tgtWater"
                  type="number"
                  className="form-input"
                  value={waterTarget}
                  onChange={(e) => setWaterTarget(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="tgtSteps">
                  <div style={styles.labelRow}><Footprints size={14} /> <span>Daily Steps Target</span></div>
                </label>
                <input
                  id="tgtSteps"
                  type="number"
                  className="form-input"
                  value={stepsTarget}
                  onChange={(e) => setStepsTarget(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label" htmlFor="tgtSleep">
                  <div style={styles.labelRow}><Moon size={14} /> <span>Daily Sleep Target (hrs)</span></div>
                </label>
                <input
                  id="tgtSleep"
                  type="number"
                  step="0.5"
                  className="form-input"
                  value={sleepTarget}
                  onChange={(e) => setSleepTarget(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" style={styles.saveBtn}>
              <span>Apply Target Updates</span>
            </button>
          </form>
        </div>

        {/* Informative card explaining monitoring targets */}
        <div style={styles.sidebarColumn}>
          <div className="glass-panel" style={styles.infoCard}>
            <div style={styles.panelHeader}>
              <Sparkles size={18} color="var(--primary)" />
              <h3 style={styles.panelTitle}>Self-Monitoring Guidelines</h3>
            </div>
            <p style={styles.infoText}>
              Configuring these targets sets the daily reference baseline displayed in your personal logs. 
              Tracking daily sleep, steps activity, and weight values chronologically maintains clear visibility 
              of your wellness progress.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    width: '100%',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
    width: '100%',
  },
  formPanel: {
    padding: '24px',
  },
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '20px',
  },
  panelTitle: {
    fontSize: '16px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
  },
  labelRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  saveBtn: {
    height: '42px',
    width: '100%',
    marginTop: '10px',
  },
  successMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    border: '1px solid #bbf7d0',
  },
  sidebarColumn: {
    display: 'flex',
    flexDirection: 'column',
  },
  infoCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  infoText: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: '1.6',
  },
};
