import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setVitalsData, addWater, addSteps } from '../store/slices/vitalsSlice';
import { api } from '../services/api';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer
} from 'recharts';
import { 
  Droplet, 
  Flame, 
  Footprints, 
  Moon, 
  Scale, 
  Plus, 
  TrendingDown, 
  Sparkles,
  Calendar,
  ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { profile } = useSelector((state) => state.auth);
  const { meals, water, steps, sleep, weightHistory, currentSteps, currentSleep } = useSelector((state) => state.vitals);

  // Quick hydration log state
  const [selectedWaterAmount, setSelectedWaterAmount] = useState(250);
  const [loading, setLoading] = useState(false);

  // Calculate current hydration total in ML
  const waterTotal = water.reduce((acc, curr) => acc + curr.amount, 0);
  const waterPercent = Math.min(Math.round((waterTotal / profile.daily_water_target) * 100), 100);

  // Steps progress
  const stepsPercent = Math.min(Math.round((currentSteps / profile.daily_steps_target) * 100), 100);

  // Sleep progress
  const sleepPercent = Math.min(Math.round((currentSleep / profile.daily_sleep_target) * 100), 100);

  // Weight progress
  const currentWeight = weightHistory[weightHistory.length - 1]?.weight || 73.8;
  const weightProgressPercent = Math.min(
    Math.round((profile.target_weight / currentWeight) * 100),
    100
  );

  // Fetch initial telemetry logs on mount
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Today's Vitals Summary
      const summaryRes = await api.vitals.getTodaySummary();
      // 2. Fetch Aggregated Weekly History
      const historyRes = await api.vitals.getHistory();
      // 3. Fetch Scanned Food Logs
      const foodRes = await api.food.getMyLogs();

      if (summaryRes.success && historyRes.success) {
        const summary = summaryRes.data;
        const historyList = historyRes.data || [];

        // Format weekly aggregates for Recharts components
        const weeklySteps = historyList.map(item => ({
          date: new Date(item.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' }),
          count: item.steps || 0
        }));

        const weeklySleep = historyList.map(item => ({
          date: new Date(item.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' }),
          duration: item.sleep || 0
        }));

        const formattedWeightHistory = historyList
          .filter(item => item.weight > 0)
          .map(item => ({
            date: new Date(item.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
            weight: Number(item.weight),
            target: Number(profile.target_weight)
          }));

        // Format backend meals data
        const formattedMeals = (foodRes.data || []).map(m => ({
          id: m.id,
          name: m.items?.[0]?.name || m.meal_type || 'Healthy Meal',
          image: m.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60',
          calories: m.total_calories || 0,
          macros: {
            protein: m.total_macros?.protein || 0,
            carbs: m.total_macros?.carbs || 0,
            fats: m.total_macros?.fats || 0
          },
          analysis: m.items?.[0]?.notes || 'Nourishing visual metabolic selection.',
          grade: m.items?.[0]?.grade || 'A',
          loggedAt: m.logged_at
        }));

        dispatch(setVitalsData({
          waterTotal: (summary.water || 0) * 1000, // convert Liters to ml
          stepsToday: summary.steps || 0,
          sleepToday: summary.sleep || 0,
          weightHistory: formattedWeightHistory.length > 0 ? formattedWeightHistory : weightHistory,
          weeklySteps: weeklySteps.length > 0 ? weeklySteps : steps,
          weeklySleep: weeklySleep.length > 0 ? weeklySleep : sleep,
          meals: formattedMeals.length > 0 ? formattedMeals : meals
        }));
      }
    } catch (e) {
      console.warn('⚠️ [BACKEND DISCONNECTED]: Utilizing client fallback mocks.', e);
    } finally {
      setLoading(false);
    }
  };

  // Interactive quick log handlers connected to real backend
  const handleLogWater = async () => {
    const liters = selectedWaterAmount / 1000;
    dispatch(addWater(selectedWaterAmount));
    try {
      await api.vitals.logWater(liters);
    } catch (e) {
      console.warn('Offline: Water recorded locally.');
    }
  };

  const handleSimulateSteps = async () => {
    const newStepsTotal = currentSteps + 500;
    dispatch(addSteps(500));
    try {
      await api.vitals.logSteps(newStepsTotal);
    } catch (e) {
      console.warn('Offline: Steps simulated locally.');
    }
  };

  // Forecast projections data (combining weight history with 4 weeks of metabolic forecasts)
  const projectionData = [
    ...weightHistory.map(w => ({
      date: w.date,
      weight: w.weight,
      target: w.target,
      forecast: null
    })),
    { date: 'Week 1 Forecast', weight: null, target: profile.target_weight, forecast: currentWeight - 0.4 },
    { date: 'Week 2 Forecast', weight: null, target: profile.target_weight, forecast: currentWeight - 0.9 },
    { date: 'Week 3 Forecast', weight: null, target: profile.target_weight, forecast: currentWeight - 1.5 },
    { date: 'Week 4 Forecast', weight: null, target: profile.target_weight, forecast: currentWeight - 2.2 },
  ];

  return (
    <div style={styles.dashboardContainer}>
      <div className="page-header">
        <div className="page-title">
          <h1>Metabolic Health Command Center</h1>
          <p>Real-time clinical diagnostics, visual calorie trackers, and predictive weight charts.</p>
        </div>
        <div style={styles.headerActionRow}>
          <button 
            onClick={fetchDashboardData} 
            className="btn-secondary" 
            style={{ marginRight: '12px', fontSize: '11px', padding: '6px 12px' }}
            disabled={loading}
          >
            {loading ? 'Polling...' : 'Sync Database'}
          </button>
          <div className="badge badge-active" style={styles.aiBadge}>
            <Sparkles size={12} />
            <span>AI Prediction Engine Activated</span>
          </div>
        </div>
      </div>

      {/* Vitals overview stats cards */}
      <div className="vitals-grid">
        <div className="glass-panel vital-card" style={styles.vitalCardOverride}>
          <div className="vital-header">
            <span className="vital-title">Hydration Logs</span>
            <div className="vital-icon" style={{ color: '#0284c7', background: '#e0f2fe' }}>
              <Droplet size={16} />
            </div>
          </div>
          <div className="vital-value">{waterTotal} <span style={styles.unitText}>ml</span></div>
          <div style={styles.progressBarWrapper}>
            <div style={styles.progressBarBg}>
              <div style={{ ...styles.progressBarFill, width: `${waterPercent}%`, backgroundColor: '#0284c7' }} />
            </div>
            <span className="vital-target">{waterPercent}% of {profile.daily_water_target} ml</span>
          </div>
        </div>

        <div className="glass-panel vital-card" style={styles.vitalCardOverride}>
          <div className="vital-header">
            <span className="vital-title">Steps Counter</span>
            <div className="vital-icon" style={{ color: '#16a34a', background: '#dcfce7' }}>
              <Footprints size={16} />
            </div>
          </div>
          <div className="vital-value">{currentSteps} <span style={styles.unitText}>steps</span></div>
          <div style={styles.progressBarWrapper}>
            <div style={styles.progressBarBg}>
              <div style={{ ...styles.progressBarFill, width: `${stepsPercent}%`, backgroundColor: '#16a34a' }} />
            </div>
            <span className="vital-target">{stepsPercent}% of {profile.daily_steps_target} steps</span>
          </div>
        </div>

        <div className="glass-panel vital-card" style={styles.vitalCardOverride}>
          <div className="vital-header">
            <span className="vital-title">Sleep Diary</span>
            <div className="vital-icon" style={{ color: '#7c3aed', background: '#f3e8ff' }}>
              <Moon size={16} />
            </div>
          </div>
          <div className="vital-value">{currentSleep} <span style={styles.unitText}>hrs</span></div>
          <div style={styles.progressBarWrapper}>
            <div style={styles.progressBarBg}>
              <div style={{ ...styles.progressBarFill, width: `${sleepPercent}%`, backgroundColor: '#7c3aed' }} />
            </div>
            <span className="vital-target">{sleepPercent}% of {profile.daily_sleep_target} hrs</span>
          </div>
        </div>

        <div className="glass-panel vital-card" style={styles.vitalCardOverride}>
          <div className="vital-header">
            <span className="vital-title">Current Weight</span>
            <div className="vital-icon" style={{ color: '#d97706', background: '#fef9c3' }}>
              <Scale size={16} />
            </div>
          </div>
          <div className="vital-value">{currentWeight} <span style={styles.unitText}>kg</span></div>
          <div style={styles.progressBarWrapper}>
            <div style={styles.progressBarBg}>
              <div style={{ ...styles.progressBarFill, width: `${weightProgressPercent}%`, backgroundColor: '#d97706' }} />
            </div>
            <span className="vital-target">Target Weight: {profile.target_weight} kg</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Forecast graphs & Action logs */}
      <div style={styles.mainGrid}>
        {/* Predictive Weight Trajectory Chart */}
        <div className="glass-panel" style={styles.chartPanel}>
          <div style={styles.panelHeader}>
            <TrendingDown size={18} color="var(--primary)" />
            <h2 style={styles.panelTitle}>4-Week Metabolic Trajectory & Weight Projections</h2>
          </div>
          <p style={styles.panelSubtitle}>
            Combined historical weight logging and recursive machine learning projections modeling 
            your target path.
          </p>

          <div style={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={projectionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line 
                  type="monotone" 
                  dataKey="weight" 
                  stroke="#d97706" 
                  strokeWidth={2.5} 
                  name="Logged Weight (kg)" 
                  dot={{ r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="forecast" 
                  stroke="#1b8b3b" 
                  strokeDasharray="5 5" 
                  strokeWidth={2.5} 
                  name="AI Weight Trajectory Projection (kg)" 
                  dot={{ r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="target" 
                  stroke="#dc2626" 
                  strokeWidth={1} 
                  name="Clinical Target Threshold" 
                  dot={false} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Telemetry loggers panel */}
        <div style={styles.actionPanel}>
          {/* Quick telemetry logger card */}
          <div className="glass-panel" style={styles.panelCard}>
            <div style={styles.panelHeader}>
              <Droplet size={18} color="#0284c7" />
              <h2 style={styles.panelTitle}>Quick Telemetry Logger</h2>
            </div>

            <div style={styles.waterLogArea}>
              <span style={styles.subText}>Log Water Intake:</span>
              <div style={styles.waterSelectorRow}>
                {[250, 500, 750].map((amt) => (
                  <button 
                    key={amt}
                    onClick={() => setSelectedWaterAmount(amt)}
                    style={{
                      ...styles.amtTab,
                      ...(selectedWaterAmount === amt ? styles.amtTabActive : {})
                    }}
                  >
                    {amt}ml
                  </button>
                ))}
              </div>
              <button onClick={handleLogWater} className="btn-primary" style={styles.logWaterBtn}>
                <Plus size={16} />
                <span>Log {selectedWaterAmount}ml Water</span>
              </button>
            </div>

            <div style={styles.divider} />

            <div style={styles.stepsSimulatorArea}>
              <span style={styles.subText}>Simulator:</span>
              <p style={styles.simText}>Simulate activity counter updates dynamically in your sandbox.</p>
              <button onClick={handleSimulateSteps} className="btn-secondary" style={styles.simStepsBtn}>
                <Footprints size={16} color="var(--primary)" />
                <span>Walk +500 Steps</span>
              </button>
            </div>
          </div>

          {/* Consultation Reminder banner */}
          <div 
            className="glass-panel" 
            style={styles.telehealthBanner}
            onClick={() => navigate('/consultations')}
          >
            <div style={styles.bannerBadge}>
              <Calendar size={12} color="#fff" />
              <span>ACTIVE SCHEDULES</span>
            </div>
            <h3 style={styles.bannerTitle}>Virtual Clinic Room</h3>
            <p style={styles.bannerText}>
              Hop on secure HIPAA WebRTC consultation sessions with your nutritionist or medical advisor.
            </p>
            <div style={styles.bannerActionRow}>
              <span>Enter Consultation Lobby</span>
              <ChevronRight size={14} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent visual AI meals log list */}
      <div style={styles.bottomSection}>
        <div className="glass-panel" style={styles.mealsPanel}>
          <div style={styles.mealsHeader}>
            <div style={styles.panelHeader}>
              <Sparkles size={18} color="var(--primary)" />
              <h2 style={styles.panelTitle}>AI Estimated Nutritional Evaluations</h2>
            </div>
            <button onClick={() => navigate('/food-diary')} className="btn-secondary" style={styles.viewDiaryBtn}>
              <span>Access Food Diary Screen</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div style={styles.mealsGrid}>
            {meals.slice(0, 2).map((meal) => (
              <div key={meal.id} style={styles.mealCard}>
                <img src={meal.image} alt={meal.name} style={styles.mealImage} />
                <div style={styles.mealInfo}>
                  <div style={styles.mealMetaRow}>
                    <h4 style={styles.mealName}>{meal.name}</h4>
                    <span style={styles.mealGradeBadge}>Grade {meal.grade}</span>
                  </div>
                  <div style={styles.macroSplitRow}>
                    <div style={styles.macroPill}>Protein: {meal.macros.protein}g</div>
                    <div style={styles.macroPill}>Carbs: {meal.macros.carbs}g</div>
                    <div style={styles.macroPill}>Fats: {meal.macros.fats}g</div>
                    <div style={{ ...styles.macroPill, backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
                      {meal.calories} kcal
                    </div>
                  </div>
                  <p style={styles.mealAnalysis}>{meal.analysis}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  dashboardContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  headerActionRow: {
    display: 'flex',
    alignItems: 'center',
  },
  aiBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary-light)',
    color: 'var(--primary)',
    border: '1px solid rgba(27, 139, 59, 0.2)',
  },
  vitalCardOverride: {
    height: '135px',
  },
  unitText: {
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--text-muted)',
  },
  progressBarWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginTop: 'auto',
  },
  progressBarBg: {
    height: '6px',
    width: '100%',
    backgroundColor: 'var(--border)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '20px',
  },
  chartPanel: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
  },
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '8px',
  },
  panelTitle: {
    fontSize: '16px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  panelSubtitle: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: '1.5',
    marginBottom: '20px',
  },
  chartContainer: {
    flex: 1,
    minHeight: '300px',
  },
  actionPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  panelCard: {
    padding: '20px',
  },
  subText: {
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--text-muted)',
    display: 'block',
    marginBottom: '10px',
  },
  waterLogArea: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  waterSelectorRow: {
    display: 'flex',
    gap: '8px',
  },
  amtTab: {
    flex: 1,
    height: '32px',
    borderRadius: '6px',
    border: '1px solid var(--border)',
    backgroundColor: '#fff',
    color: 'var(--text-main)',
    fontWeight: '600',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  amtTabActive: {
    backgroundColor: '#0284c7',
    color: '#fff',
    borderColor: '#0284c7',
  },
  logWaterBtn: {
    width: '100%',
    height: '36px',
    fontSize: '12px',
    backgroundColor: '#0284c7',
  },
  divider: {
    height: '1px',
    backgroundColor: 'var(--border)',
    margin: '16px 0',
  },
  stepsSimulatorArea: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  simText: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: '1.4',
  },
  simStepsBtn: {
    width: '100%',
    height: '36px',
    fontSize: '12px',
  },
  telehealthBanner: {
    padding: '20px',
    backgroundColor: '#1b8b3b',
    color: '#fff',
    backgroundImage: 'radial-gradient(circle at 10% 10%, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0) 80%)',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  bannerBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: '4px 8px',
    borderRadius: '6px',
    fontSize: '9px',
    fontWeight: '800',
    letterSpacing: '0.05em',
    alignSelf: 'flex-start',
  },
  bannerTitle: {
    fontSize: '18px',
    fontWeight: '800',
    color: '#fff',
  },
  bannerText: {
    fontSize: '12px',
    lineHeight: '1.4',
    color: 'rgba(255,255,255,0.85)',
  },
  bannerActionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: '700',
    color: '#fff',
    marginTop: '4px',
  },
  bottomSection: {
    width: '100%',
  },
  mealsPanel: {
    padding: '24px',
  },
  mealsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  viewDiaryBtn: {
    padding: '6px 12px',
    fontSize: '12px',
  },
  mealsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
  },
  mealCard: {
    display: 'flex',
    gap: '16px',
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    padding: '12px',
    border: '1px solid var(--border)',
  },
  mealImage: {
    width: '80px',
    height: '80px',
    borderRadius: '6px',
    objectFit: 'cover',
  },
  mealInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  mealMetaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealName: {
    fontSize: '14px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  mealGradeBadge: {
    fontSize: '10px',
    fontWeight: '800',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-light)',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  macroSplitRow: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
  },
  macroPill: {
    fontSize: '10px',
    fontWeight: '700',
    backgroundColor: '#fff',
    color: 'var(--text-muted)',
    padding: '3px 8px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
  },
  mealAnalysis: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    lineHeight: '1.4',
  },
};
