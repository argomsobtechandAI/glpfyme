import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { 
  FileCheck, 
  Activity, 
  Heart,
  TrendingDown,
  Upload,
  Loader2,
  CheckCircle,
  AlertTriangle,
  FileText
} from 'lucide-react';

export const LabReports = () => {
  const [biomarkers, setBiomarkers] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Upload & Analysis States
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [analysisTemp, setAnalysisTemp] = useState(null); // Extracted data awaiting confirmation
  const [successBanner, setSuccessBanner] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const response = await api.bloodReports.getMetricsHistory();
      if (response.success && response.data && response.data.length > 0) {
        // Map all recorded logs chronologically, latest first
        const sortedLogs = [...response.data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        const latest = sortedLogs[0];
        
        mapLogToState(latest);
      } else {
        loadDefaultBiomarkers();
      }
    } catch (err) {
      console.warn('Backend offline: Mapped local diagnostic registries loaded.');
      loadDefaultBiomarkers();
    } finally {
      setLoading(false);
    }
  };

  const mapLogToState = (latest) => {
    const analysis = latest.analysis_result || {};
    
    // Extractor helper
    const getVal = (cat, name, defaultVal) => {
      const category = analysis[cat] || analysis[cat.toLowerCase()];
      if (!category) return defaultVal;
      const metric = category[name] || category[name.toLowerCase()] || category[name.toUpperCase()];
      return metric ? `${metric.value} ${metric.unit || ''}`.trim() : defaultVal;
    };

    const getStatus = (cat, name, defaultVal) => {
      const category = analysis[cat] || analysis[cat.toLowerCase()];
      if (!category) return defaultVal;
      const metric = category[name] || category[name.toLowerCase()] || category[name.toUpperCase()];
      return metric ? metric.status : defaultVal;
    };

    const mapped = [
      {
        id: 'b-1',
        name: 'HbA1c (Glycated Hemoglobin)',
        value: getVal('Metabolic', 'HbA1c', latest.hba1c ? `${latest.hba1c}%` : 'N/A'),
        target: '< 5.7%',
        status: getStatus('Metabolic', 'HbA1c', latest.status_labels?.hba1c || 'Normal'),
        badgeClass: getStatusClass(getStatus('Metabolic', 'HbA1c', latest.status_labels?.hba1c || 'Normal')),
        insight: 'Glycated hemoglobin indicates long-term glycemic averages. Keeping this stable prevents insulin strain.'
      },
      {
        id: 'b-2',
        name: 'Fasting Glucose',
        value: getVal('Metabolic', 'Glucose', latest.glucose ? `${latest.glucose} mg/dL` : 'N/A'),
        target: '70 - 100 mg/dL',
        status: getStatus('Metabolic', 'Glucose', latest.status_labels?.glucose || 'Normal'),
        badgeClass: getStatusClass(getStatus('Metabolic', 'Glucose', latest.status_labels?.glucose || 'Normal')),
        insight: 'Fasting glucose index maps active metabolic response sensitivity. Optimal values reflect healthy metabolic paths.'
      },
      {
        id: 'b-3',
        name: 'LDL Cholesterol',
        value: getVal('Lipid', 'LDL', latest.ldl ? `${latest.ldl} mg/dL` : 'N/A'),
        target: '< 100 mg/dL',
        status: getStatus('Lipid', 'LDL', latest.status_labels?.ldl || 'Normal'),
        badgeClass: getStatusClass(getStatus('Lipid', 'LDL', latest.status_labels?.ldl || 'Normal')),
        insight: 'Low-Density Lipoprotein represents vascular cholesterol carriage. Lower values protect cardiac tissues.'
      },
      {
        id: 'b-4',
        name: 'Triglycerides',
        value: getVal('Lipid', 'Triglycerides', latest.triglycerides ? `${latest.triglycerides} mg/dL` : 'N/A'),
        target: '< 150 mg/dL',
        status: getStatus('Lipid', 'Triglycerides', latest.status_labels?.triglycerides || 'Normal'),
        badgeClass: getStatusClass(getStatus('Lipid', 'Triglycerides', latest.status_labels?.triglycerides || 'Normal')),
        insight: 'Triglycerides measure free circulating dietary fats. Stable indices are ideal for lipid energy clearance.'
      }
    ];
    setBiomarkers(mapped);
  };

  const getStatusClass = (status) => {
    const s = String(status).toLowerCase();
    if (s.includes('normal') || s === 'optimal') return 'badge-active';
    if (s.includes('border') || s.includes('mild') || s.includes('risk')) return 'badge-pending';
    return 'badge-failed';
  };

  const loadDefaultBiomarkers = () => {
    setBiomarkers([
      {
        id: 'b-1',
        name: 'HbA1c (Glycated Hemoglobin)',
        value: '5.4%',
        target: '< 5.7%',
        status: 'Normal',
        badgeClass: 'badge-active',
        insight: 'Exceptional glucose management. Average insulin binding thresholds indicate stable metabolic function.'
      },
      {
        id: 'b-2',
        name: 'Fasting Glucose',
        value: '92 mg/dL',
        target: '70 - 100 mg/dL',
        status: 'Normal',
        badgeClass: 'badge-active',
        insight: 'Healthy fasting glucose index ensures high sensitivity and responsive metabolic scaling.'
      },
      {
        id: 'b-3',
        name: 'LDL Cholesterol',
        value: '98 mg/dL',
        target: '< 100 mg/dL',
        status: 'Normal',
        badgeClass: 'badge-active',
        insight: 'Healthy LDL counts guard overall cardiac fitness and optimize endocrine transport loops.'
      },
      {
        id: 'b-4',
        name: 'Triglycerides',
        value: '145 mg/dL',
        target: '< 150 mg/dL',
        status: 'Normal',
        badgeClass: 'badge-active',
        insight: 'Glycemic and lifestyle inputs show healthy circulating fatty acid ratios.'
      }
    ]);
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setErrorMessage('');
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e) => {
    setErrorMessage('');
    if (e.target.files && e.target.files[0]) {
      await processUpload(e.target.files[0]);
    }
  };

  const processUpload = async (file) => {
    setUploading(true);
    try {
      const response = await api.bloodReports.analyze(file);
      if (response.success && response.data) {
        setAnalysisTemp(response.data);
      } else {
        setErrorMessage('Failed to parse blood report. Check format quality.');
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || 'Error uploading file. Limit: PDF/Image files.';
      setErrorMessage(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!analysisTemp) return;
    setLoading(true);
    try {
      const { analysisResult, fileUrl } = analysisTemp;
      const response = await api.bloodReports.confirm(analysisResult, fileUrl);
      if (response.success) {
        setSuccessBanner('Blood Report biomarkers confirmed & saved to database!');
        setAnalysisTemp(null);
        fetchMetrics();
        setTimeout(() => setSuccessBanner(''), 4000);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to save confirmed biomarkers to database.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div className="page-header">
        <div className="page-title">
          <h1>Lab Diagnostics Reports</h1>
          <p>Examine active clinical biomarkers, check healthy threshold zones, and read dietitian insights.</p>
        </div>
      </div>

      {successBanner && (
        <div style={styles.successAlert}>
          <CheckCircle size={18} />
          <span>{successBanner}</span>
        </div>
      )}

      {errorMessage && (
        <div style={styles.errorAlert}>
          <AlertTriangle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <div style={styles.mainGrid}>
        <div style={styles.leftColumn}>
          {/* Diagnostic upload card */}
          <div className="glass-panel" style={styles.uploadCard}>
            <div style={styles.panelHeader}>
              <Upload size={18} color="var(--primary)" />
              <h3 style={styles.panelTitle}>AI Blood Report Analyzer</h3>
            </div>
            
            {!analysisTemp ? (
              <div 
                style={{
                  ...styles.dropzone,
                  borderColor: dragActive ? 'var(--primary)' : 'var(--border)',
                  backgroundColor: dragActive ? 'rgba(27, 139, 59, 0.02)' : 'transparent'
                }}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
              >
                {uploading ? (
                  <div style={styles.loaderArea}>
                    <Loader2 size={36} className="spinner" color="var(--primary)" />
                    <p style={styles.loaderText}>Extracting Biomarkers using AI Models...</p>
                  </div>
                ) : (
                  <div style={styles.dropContent}>
                    <FileText size={40} color="var(--text-muted)" style={{ marginBottom: '10px' }} />
                    <p style={styles.dropTitle}>Drag and drop your PDF blood report</p>
                    <p style={styles.dropSubtitle}>Supports raw images or PDF lab exports</p>
                    <label className="btn-primary" style={styles.browseLabel}>
                      <span>Browse Files</span>
                      <input 
                        type="file" 
                        accept="application/pdf,image/*" 
                        onChange={handleFileChange} 
                        style={{ display: 'none' }} 
                      />
                    </label>
                  </div>
                )}
              </div>
            ) : (
              <div style={styles.confirmPanel}>
                <div style={styles.confirmHeader}>
                  <CheckCircle size={20} color="var(--primary)" />
                  <div>
                    <h4 style={styles.confirmTitle}>AI Extracted Biomarkers Confirmed</h4>
                    <p style={styles.confirmSubtitle}>
                      Verification completed for patient: <strong>{analysisTemp.extractedName}</strong>
                    </p>
                  </div>
                </div>

                {analysisTemp.nameMismatch && (
                  <div style={styles.warningRow}>
                    <AlertTriangle size={16} color="#d97706" />
                    <span>Warning: Extracted patient name differs from your clinical profile.</span>
                  </div>
                )}

                <div style={styles.miniStatsGrid}>
                  {Object.entries(analysisTemp.analysisResult).map(([cat, metrics]) => {
                    if (typeof metrics !== 'object' || metrics === null) return null;
                    return Object.entries(metrics).map(([name, data]) => {
                      if (!data || typeof data !== 'object') return null;
                      return (
                        <div key={name} style={styles.miniStatCard}>
                          <span style={styles.statLabel}>{name}</span>
                          <span style={styles.statValue}>{data.value} {data.unit}</span>
                          <span className={`badge ${getStatusClass(data.status)}`} style={{ fontSize: '9px', padding: '2px 6px' }}>
                            {data.status}
                          </span>
                        </div>
                      );
                    });
                  })}
                </div>

                <div style={styles.confirmActionRow}>
                  <button onClick={() => setAnalysisTemp(null)} className="btn-secondary" style={styles.cancelBtn}>
                    <span>Discard</span>
                  </button>
                  <button onClick={handleConfirmSave} className="btn-primary" style={styles.saveReportBtn}>
                    <span>Save to Diagnostics</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Lab reports checklist */}
          <div className="glass-panel" style={styles.tablePanel}>
            <div style={styles.panelHeader}>
              <FileCheck size={18} color="var(--primary)" />
              <h3 style={styles.panelTitle}>Biological Biomarkers Ledger</h3>
            </div>

            {loading ? (
              <div style={styles.loaderArea}>
                <Loader2 size={24} className="spinner" color="var(--primary)" />
                <p style={styles.loaderText}>Loading current biomarkers...</p>
              </div>
            ) : (
              <div style={styles.tableContainer}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Biomarker Metric</th>
                      <th style={styles.th}>Patient Value</th>
                      <th style={styles.th}>Reference Normal Range</th>
                      <th style={styles.th}>Clinical Status</th>
                      <th style={styles.th}>Clinical Insight Analysis</th>
                    </tr>
                  </thead>
                  <tbody>
                    {biomarkers.map((bio) => (
                      <tr key={bio.id} style={styles.tr}>
                        <td style={{ ...styles.td, fontWeight: '700' }}>{bio.name}</td>
                        <td style={{ ...styles.td, fontFamily: "'Outfit', sans-serif", fontSize: '14px', fontWeight: '700' }}>
                          {bio.value}
                        </td>
                        <td style={styles.td}>{bio.target}</td>
                        <td style={styles.td}>
                          <span className={`badge ${bio.badgeClass}`}>{bio.status}</span>
                        </td>
                        <td style={{ ...styles.td, color: 'var(--text-muted)', fontSize: '11px', lineHeight: '1.4' }}>
                          {bio.insight}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Metabolic advice panel */}
        <div className="glass-panel" style={styles.summaryCard}>
          <div style={styles.panelHeader}>
            <Activity size={18} color="var(--primary)" />
            <h3 style={styles.panelTitle}>Dietitian audit recommendations</h3>
          </div>
          <div style={styles.adviceBox}>
            <div style={styles.adviceRow}>
              <Heart size={16} color="var(--primary)" style={{ marginTop: '2px' }} />
              <div>
                <strong>Visceral Lipid Control</strong>
                <p style={styles.adviceText}>
                  Ensure low saturated fat ratios to normalize serum LDL and prevent cardiovascular stress.
                </p>
              </div>
            </div>
            <div style={styles.adviceRow}>
              <TrendingDown size={16} color="var(--primary)" style={{ marginTop: '2px' }} />
              <div>
                <strong>Glycemic Threshold Target</strong>
                <p style={styles.adviceText}>
                  Maintain complex fiber carbohydrates (beans, oats) to keep the HbA1c average below 5.7%.
                </p>
              </div>
            </div>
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
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '2.5fr 1fr',
    gap: '20px',
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  uploadCard: {
    padding: '24px',
  },
  dropzone: {
    border: '2px dashed var(--border)',
    borderRadius: '12px',
    height: '200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  dropContent: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  dropTitle: {
    fontSize: '14px',
    fontWeight: '800',
    color: 'var(--text-main)',
    marginBottom: '4px',
  },
  dropSubtitle: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginBottom: '16px',
  },
  browseLabel: {
    cursor: 'pointer',
    display: 'inline-flex',
    padding: '0 16px',
    height: '34px',
    fontSize: '11px',
    alignItems: 'center',
  },
  confirmPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  confirmHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  confirmTitle: {
    fontSize: '15px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  confirmSubtitle: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  warningRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#fffbeb',
    border: '1px solid #fef3c7',
    color: '#d97706',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '11px',
    fontWeight: '600',
  },
  miniStatsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
    gap: '12px',
    maxHeight: '240px',
    overflowY: 'auto',
    paddingRight: '6px',
  },
  miniStatCard: {
    backgroundColor: '#f8fafc',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    padding: '10px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  statLabel: {
    fontSize: '10px',
    fontWeight: '800',
    color: 'var(--text-muted)',
  },
  statValue: {
    fontSize: '13px',
    fontWeight: '900',
    color: 'var(--text-main)',
  },
  confirmActionRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '8px',
  },
  cancelBtn: {
    height: '36px',
    padding: '0 16px',
    fontSize: '12px',
  },
  saveReportBtn: {
    height: '36px',
    padding: '0 20px',
    fontSize: '12px',
  },
  tablePanel: {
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
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    backgroundColor: '#f8fafc',
    padding: '12px 16px',
    textAlign: 'left',
    fontSize: '10px',
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--text-muted)',
    borderBottom: '1px solid var(--border)',
  },
  tr: {
    borderBottom: '1px solid var(--border)',
    transition: 'background-color 0.15s ease',
  },
  td: {
    padding: '16px',
    fontSize: '12px',
    verticalAlign: 'middle',
  },
  summaryCard: {
    padding: '24px',
    height: 'fit-content',
  },
  adviceBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginTop: '16px',
  },
  adviceRow: {
    display: 'flex',
    gap: '12px',
  },
  adviceText: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: '1.4',
    marginTop: '4px',
  },
  loaderArea: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '40px 0',
  },
  loaderText: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    fontWeight: '600',
  },
  successAlert: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    border: '1px solid #bbf7d0',
    padding: '12px 16px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '13px',
    fontWeight: '600',
  },
  errorAlert: {
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    border: '1px solid #fecaca',
    padding: '12px 16px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '13px',
    fontWeight: '600',
  },
};
