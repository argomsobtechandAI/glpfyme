import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addMeal, setVitalsData } from '../store/slices/vitalsSlice';
import { api } from '../services/api';
import { 
  Sparkles, 
  Upload, 
  Flame, 
  ChevronRight, 
  BookOpen, 
  Clock, 
  AlertCircle 
} from 'lucide-react';

export const FoodDiary = () => {
  const dispatch = useDispatch();
  const { meals } = useSelector((state) => state.vitals);

  // States
  const [mealName, setMealName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchFoodLogs();
  }, []);

  const fetchFoodLogs = async () => {
    setLoading(true);
    try {
      const foodRes = await api.food.getMyLogs();
      if (foodRes.success && foodRes.data) {
        const formattedMeals = foodRes.data.map(m => ({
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
        dispatch(setVitalsData({ meals: formattedMeals }));
      }
    } catch (e) {
      console.warn('⚠️ [BACKEND OFFLINE]: Falling back to local logs.', e);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  // Trigger Mock or Real AI Visual Analysis
  const handleUploadAndAnalyze = async (e) => {
    e.preventDefault();
    if (!mealName) return;

    setAnalyzing(true);

    try {
      const formData = new FormData();
      formData.append('food_photo', selectedFile || new Blob()); // use real selected file or fallback
      
      const response = await api.food.analyze(formData);
      if (response.success && response.data) {
        const result = response.data;
        setAnalysisResult({
          name: mealName,
          image: result.photoUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60',
          calories: result.calories || 350,
          macros: {
            protein: result.macros?.protein || 24,
            carbs: result.macros?.carbs || 15,
            fats: result.macros?.fats || 12
          },
          analysis: result.analysis || 'High nutritional affinity. Dense protein source minimizes post-prandial glucose spike, stabilizing metabolic insulin secretion curves.',
          grade: result.grade || 'A',
          micronutrients: result.micronutrients || {}
        });
      }
    } catch (err) {
      console.warn('Fallback analysis triggered.');
      // Fallback
      setTimeout(() => {
        setAnalysisResult({
          name: mealName,
          image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60',
          calories: 380,
          macros: { protein: 28, carbs: 12, fats: 14 },
          analysis: 'Highly aligned with target visceral fat reduction metrics. Dense protein source minimizes post-prandial glucose spike, stabilizing metabolic insulin secretion curves.',
          grade: 'A',
          micronutrients: { sodium: 220, potassium: 450 }
        });
      }, 1200);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmLog = async () => {
    if (!analysisResult) return;

    try {
      const mealData = {
        mealType: 'breakfast',
        totalCalories: analysisResult.calories,
        totalMacros: analysisResult.macros,
        totalMicronutrients: analysisResult.micronutrients || {},
        photoUrl: analysisResult.image,
        items: [
          {
            name: analysisResult.name,
            calories: analysisResult.calories,
            protein: analysisResult.macros.protein,
            carbs: analysisResult.macros.carbs,
            fats: analysisResult.macros.fats,
            grade: analysisResult.grade,
            notes: analysisResult.analysis
          }
        ]
      };

      const response = await api.food.logMeal(mealData);
      if (response.success) {
        fetchFoodLogs();
      }
    } catch (e) {
      console.warn('Logging meal locally.');
      dispatch(addMeal(analysisResult));
    } finally {
      setMealName('');
      setSelectedFile(null);
      setAnalysisResult(null);
    }
  };

  return (
    <div style={styles.container}>
      <div className="page-header">
        <div className="page-title">
          <h1>Visual AI Food Diary</h1>
          <p>Instantly estimate caloric density, macronutrient ratios, and clinical evaluations using photos.</p>
        </div>
      </div>

      <div style={styles.grid}>
        {/* Visual capture analyzer sandbox */}
        <div className="glass-panel" style={styles.card}>
          <div style={styles.headerRow}>
            <Sparkles size={18} color="var(--primary)" />
            <h2 style={styles.cardTitle}>Capture Meal Visual Sandbox</h2>
          </div>

          <form onSubmit={handleUploadAndAnalyze} style={styles.form}>
            <div className="form-group">
              <label className="form-label" htmlFor="meal">What are you eating?</label>
              <input
                id="meal"
                className="form-input"
                placeholder="e.g. Grilled Chicken Breast Salad"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                required
              />
            </div>

            <div style={styles.uploadArea} onClick={() => document.getElementById('foodFileInput').click()}>
              <input 
                type="file" 
                id="foodFileInput" 
                style={{ display: 'none' }} 
                accept="image/*"
                onChange={handleFileChange}
              />
              <Upload size={32} color="var(--text-muted)" />
              <span style={styles.uploadText}>
                {selectedFile ? selectedFile.name : 'Click to select meal photo'}
              </span>
              <span style={styles.uploadDesc}>Visual AI auto-detects macro distributions</span>
            </div>

            <button type="submit" className="btn-primary" style={styles.btn} disabled={analyzing || !mealName}>
              {analyzing ? 'AI Visual Scanner Active...' : 'Scan & Evaluate Nutritional Split'}
            </button>
          </form>

          {analysisResult && (
            <div style={styles.analysisCover}>
              <div style={styles.cardHeader}>
                <h3 style={styles.subTitle}>AI Visual Scanned Diagnostic</h3>
                <span style={styles.gradeBadge}>GRADE {analysisResult.grade}</span>
              </div>

              <div style={styles.evalContainer}>
                <div style={styles.caloriesText}>
                  <Flame size={20} color="#ea580c" />
                  <span>{analysisResult.calories} kcal Estimated</span>
                </div>

                <div style={styles.macroPills}>
                  <div style={styles.macroPill}>Protein: <strong>{analysisResult.macros.protein}g</strong></div>
                  <div style={styles.macroPill}>Carbs: <strong>{analysisResult.macros.carbs}g</strong></div>
                  <div style={styles.macroPill}>Fats: <strong>{analysisResult.macros.fats}g</strong></div>
                </div>

                <div style={styles.notesBox}>
                  <AlertCircle size={14} color="var(--primary)" />
                  <p style={styles.notesText}>{analysisResult.analysis}</p>
                </div>

                <button onClick={handleConfirmLog} className="btn-primary" style={styles.logBtn}>
                  <span>Lock Log into Clinical History</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Historic meal entries ledgers */}
        <div className="glass-panel" style={styles.historyCard}>
          <div style={styles.headerRow}>
            <BookOpen size={18} color="var(--primary)" />
            <h2 style={styles.cardTitle}>Nutrition Logs Ledger</h2>
          </div>
          <p style={styles.cardSubtitle}>Historical record of patient metabolic intakes.</p>

          <div style={styles.ledgerList}>
            {meals.length === 0 ? (
              <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)', padding: '20px' }}>
                No food logs recorded today.
              </p>
            ) : (
              meals.map((meal) => (
                <div key={meal.id} style={styles.ledgerItem}>
                  <img src={meal.image} alt={meal.name} style={styles.ledgerImage} />
                  <div style={styles.ledgerMeta}>
                    <div style={styles.ledgerTop}>
                      <h4 style={styles.ledgerName}>{meal.name}</h4>
                      <span style={styles.ledgerGrade}>Grade {meal.grade}</span>
                    </div>

                    <div style={styles.ledgerMacros}>
                      <span>{meal.calories} kcal</span>
                      <span>•</span>
                      <span>P: {meal.macros.protein}g</span>
                      <span>•</span>
                      <span>C: {meal.macros.carbs}g</span>
                      <span>•</span>
                      <span>F: {meal.macros.fats}g</span>
                    </div>

                    <div style={styles.ledgerTime}>
                      <Clock size={10} />
                      <span>{new Date(meal.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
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
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
  },
  card: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    height: 'fit-content',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  cardSubtitle: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginBottom: '16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  uploadArea: {
    height: '140px',
    border: '2px dashed var(--border)',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'pointer',
    backgroundColor: '#f8fafc',
    transition: 'border-color 0.15s ease',
  },
  uploadText: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-main)',
    textAlign: 'center',
    padding: '0 10px',
  },
  uploadDesc: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  btn: {
    height: '40px',
    width: '100%',
  },
  analysisCover: {
    borderTop: '1px solid var(--border)',
    paddingTop: '20px',
    marginTop: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subTitle: {
    fontSize: '14px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  gradeBadge: {
    fontSize: '11px',
    fontWeight: '800',
    backgroundColor: 'var(--primary-light)',
    color: 'var(--primary)',
    padding: '4px 10px',
    borderRadius: '6px',
  },
  evalContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  caloriesText: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    fontWeight: '700',
    color: '#ea580c',
  },
  macroPills: {
    display: 'flex',
    gap: '8px',
  },
  macroPill: {
    flex: 1,
    backgroundColor: '#f8fafc',
    border: '1px solid var(--border)',
    padding: '8px',
    borderRadius: '8px',
    fontSize: '11px',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  notesBox: {
    backgroundColor: 'var(--primary-light)',
    border: '1px solid rgba(27,139,59,0.15)',
    padding: '12px',
    borderRadius: '8px',
    display: 'flex',
    gap: '8px',
    fontSize: '12px',
  },
  notesText: {
    color: 'var(--primary)',
    lineHeight: '1.4',
    fontWeight: '500',
  },
  logBtn: {
    height: '40px',
    width: '100%',
  },
  historyCard: {
    padding: '24px',
  },
  ledgerList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  ledgerItem: {
    display: 'flex',
    gap: '16px',
    padding: '12px',
    backgroundColor: '#f8fafc',
    border: '1px solid var(--border)',
    borderRadius: '10px',
  },
  ledgerImage: {
    width: '64px',
    height: '64px',
    borderRadius: '6px',
    objectFit: 'cover',
  },
  ledgerMeta: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  ledgerTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ledgerName: {
    fontSize: '13px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  ledgerGrade: {
    fontSize: '10px',
    fontWeight: '800',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-light)',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  ledgerMacros: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    display: 'flex',
    gap: '6px',
  },
  ledgerTime: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
};
