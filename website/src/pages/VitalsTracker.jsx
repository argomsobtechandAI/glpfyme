import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setVitalsData, addWeightLog, addSleep } from '../store/slices/vitalsSlice';
import { api } from '../services/api';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { 
  Scale, 
  Moon, 
  Footprints, 
  Plus
} from 'lucide-react';

export const VitalsTracker = () => {
  const dispatch = useDispatch();
  const { profile } = useSelector((state) => state.auth);
  const { weightHistory, sleep, steps } = useSelector((state) => state.vitals);

  // States
  const [logWeight, setLogWeight] = useState('');
  const [logSleep, setLogSleep] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchVitalsHistory();
  }, []);

  const fetchVitalsHistory = async () => {
    setLoading(true);
    try {
      const historyRes = await api.vitals.getHistory();
      if (historyRes.success && historyRes.data) {
        const historyList = historyRes.data;
        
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

        dispatch(setVitalsData({
          weightHistory: formattedWeightHistory,
          weeklySteps,
          weeklySleep
        }));
      }
    } catch (e) {
      console.warn('⚠️ [BACKEND OFFLINE]: Fallback to local logs.', e);
    } finally {
      setLoading(false);
    }
  };

  const handleWeightSubmit = async (e) => {
    e.preventDefault();
    if (!logWeight) return;

    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    dispatch(addWeightLog({
      date: today,
      weight: parseFloat(logWeight),
      target: profile.target_weight
    }));

    try {
      await api.vitals.logWeight(parseFloat(logWeight));
      fetchVitalsHistory();
    } catch (err) {
      console.warn('Offline: Weight recorded locally.');
    } finally {
      setLogWeight('');
    }
  };

  const handleSleepSubmit = async (e) => {
    e.preventDefault();
    if (!logSleep) return;

    dispatch(addSleep(parseFloat(logSleep)));

    try {
      await api.vitals.logSleep(parseFloat(logSleep), 'good');
      fetchVitalsHistory();
    } catch (err) {
      console.warn('Offline: Sleep recorded locally.');
    } finally {
      setLogSleep('');
    }
  };

  return (
    <div style={styles.container}>
      <div className="page-header">
        <div className="page-title">
          <h1>Telemetry Trackers</h1>
          <p>Chart your weekly steps count, monitor sleep durations, and record biological weight variables.</p>
        </div>
      </div>

      {/* Manual telemetry input panel */}
      <div style={styles.inputGrid}>
        <div className="glass-panel" style={styles.card}>
          <div style={styles.cardHeader}>
            <Scale size={18} color="var(--primary)" />
            <h3 style={styles.cardTitle}>Record Weight Entry</h3>
          </div>
          <form onSubmit={handleWeightSubmit} style={styles.form}>
            <div className="form-group">
              <label className="form-label" htmlFor="weightInput">Biological Weight (kg)</label>
              <input
                id="weightInput"
                type="number"
                step="0.1"
                className="form-input"
                placeholder="e.g. 74.2"
                value={logWeight}
                onChange={(e) => setLogWeight(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary" style={styles.btn}>
              <Plus size={16} />
              <span>Record Weight Log</span>
            </button>
          </form>
        </div>

        <div className="glass-panel" style={styles.card}>
          <div style={styles.cardHeader}>
            <Moon size={18} color="#7c3aed" />
            <h3 style={styles.cardTitle}>Record Sleep Duration</h3>
          </div>
          <form onSubmit={handleSleepSubmit} style={styles.form}>
            <div className="form-group">
              <label className="form-label" htmlFor="sleepInput">Sleep Duration (hrs)</label>
              <input
                id="sleepInput"
                type="number"
                step="0.5"
                className="form-input"
                placeholder="e.g. 7.5"
                value={logSleep}
                onChange={(e) => setLogSleep(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary" style={{ ...styles.btn, backgroundColor: '#7c3aed' }}>
              <Plus size={16} />
              <span>Record Sleep Log</span>
            </button>
          </form>
        </div>
      </div>

      {/* Weekly Activity Charts */}
      <div style={styles.chartsGrid}>
        {/* Steps Weekly graph */}
        <div className="glass-panel" style={styles.chartCard}>
          <div style={styles.chartHeader}>
            <Footprints size={18} color="#16a34a" />
            <h3 style={styles.cardTitle}>Weekly Activity Progress (Steps)</h3>
          </div>
          <div style={styles.chartBox}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={steps} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} name="Steps Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sleep Weekly graph */}
        <div className="glass-panel" style={styles.chartCard}>
          <div style={styles.chartHeader}>
            <Moon size={18} color="#7c3aed" />
            <h3 style={styles.cardTitle}>Weekly Sleep Duration Logs</h3>
          </div>
          <div style={styles.chartBox}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={sleep} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                <Bar dataKey="duration" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Sleep Duration (hrs)" />
              </BarChart>
            </ResponsiveContainer>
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
  },
  inputGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
  },
  card: {
    padding: '20px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '16px',
  },
  cardTitle: {
    fontSize: '14px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  btn: {
    height: '38px',
    fontSize: '12px',
    width: '100%',
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
  },
  chartCard: {
    padding: '24px',
  },
  chartHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '20px',
  },
  chartBox: {
    width: '100%',
    height: '240px',
  },
};
