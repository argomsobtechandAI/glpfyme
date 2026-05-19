import React, { useState, useEffect } from 'react';
import { Table, Row, Col, Progress, Tag, Button, Typography, Space, Modal, List, Spin, Statistic, Avatar, Card, message, Divider, Input, Tabs } from 'antd';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer
} from 'recharts';
import { useSelector } from 'react-redux';
import { 
  ThunderboltOutlined, 
  WarningOutlined,
  ArrowRightOutlined,
  StockOutlined,
  ExperimentOutlined,
  SearchOutlined
} from '@ant-design/icons';
import api from '../api/api';
import dayjs from 'dayjs';

const Predictions = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const dateRange = useSelector(state => state.admin.dateRange);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientData, setPatientData] = useState(null);
  const [projections, setProjections] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [projectionDays, setProjectionDays] = useState(90);
  const [projectionsLoading, setProjectionsLoading] = useState(false);
  const [projectedIndex, setProjectedIndex] = useState(null);
  const [projectedPillars, setProjectedPillars] = useState(null);

  useEffect(() => {
    fetchPatients();
  }, [dateRange]);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/patients', {
        params: {
          startDate: dateRange[0],
          endDate: dateRange[1]
        }
      });
      setPatients(response.data.data);
    } catch (error) {
      message.error('Error fetching data');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjections = async (patientId, days) => {
    setProjectionsLoading(true);
    try {
      const response = await api.get(`/admin/patients/${patientId}/projections`, {
        params: { days }
      });
      setProjections(response.data.data.projections);
      setProjectedIndex(response.data.data.overall_index);
      setProjectedPillars(response.data.data.pillar_scores);
    } catch (error) {
      message.error('Error fetching fresh projections');
    } finally {
      setProjectionsLoading(false);
    }
  };

  const handleDaysChange = (value) => {
    setProjectionDays(value);
    if (selectedPatient) {
      fetchProjections(selectedPatient.id, value);
    }
  };

  const filteredPatients = patients.filter(p => {
    const searchLower = searchText.toLowerCase();
    const patientName = `${p.first_name} ${p.last_name}`.toLowerCase();
    return patientName.includes(searchLower) || p.email?.toLowerCase().includes(searchLower);
  });

  const showPatientDetails = async (patient) => {
    setSelectedPatient(patient);
    setIsModalVisible(true);
    setPatientData(null);
    setProjections([]);
    setProjectedIndex(null);
    setProjectedPillars(null);
    setProjectionDays(90); // Reset to 90
    try {
      const response = await api.get(`/admin/patients/${patient.id}`);
      const data = response.data.data;
      const latestLog = data.scores[0];
      
      setPatientData({
        overall_index: latestLog?.overall_index || 0,
        pillar_scores: latestLog?.pillar_scores || {},
        lifestyle_impact: latestLog?.lifestyle_impact || 0
      });

      // Initial 90-day projection
      fetchProjections(patient.id, 90);
      
    } catch (error) {
      message.error('Error fetching AI data');
    }
  };

  const getCategorizedProjections = () => {
    const categories = {
      METABOLIC: ['GLUCOSE', 'HBA1C'],
      LIPID: ['LDL', 'HDL', 'TRIGLYCERIDES', 'VLDL', 'CHOLESTEROL'],
      LIVER: ['SGPT', 'SGOT', 'BILIRUBIN', 'GGT'],
      KIDNEY: ['CREATININE', 'UREA', 'URIC ACID'],
      NUTRIENTS: ['VITAMIN D', 'VITAMIN B12', 'CALCIUM', 'IRON', 'HEMOGLOBIN']
    };

    const result = {};
    Object.keys(categories).forEach(cat => {
      result[cat] = projections.filter(p => categories[cat].includes(p.metric_name));
    });
    return result;
  };

  const columns = [
    {
      title: 'PATIENT',
      key: 'name',
      render: (text, record) => (
        <Space size="small">
          <Avatar size={24} style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontWeight: 'bold', fontSize: 10 }}>{record.first_name[0]}</Avatar>
          <span style={{ fontWeight: 700, fontSize: 11 }}>{record.first_name} {record.last_name}</span>
        </Space>
      ),
    },
    {
      title: 'HEALTH INDEX',
      key: 'index',
      render: (text, record) => (
        <div style={{ width: 120 }}>
           <Progress 
            percent={record.latest_score || 0} 
            size="small" 
            strokeColor={record.latest_score > 80 ? 'var(--success)' : record.latest_score > 60 ? 'var(--warning)' : 'var(--danger)'}
            railColor="#f1f5f9"
            showInfo={false}
          />
          <div style={{ fontSize: 9, fontWeight: 800, color: '#94a3b8', marginTop: 2 }}>SCORE: {record.latest_score || '--'}</div>
        </div>
      ),
    },
    {
      title: 'DIAGNOSTIC STATUS',
      key: 'status',
      render: (text, record) => {
        const s = record.latest_score || 0;
        return (
          <Space size={4} wrap>
            <Tag style={{ 
              background: s > 80 ? '#dcfce7' : s > 60 ? '#fef9c3' : '#fee2e2', 
              color: s > 80 ? '#166534' : s > 60 ? '#854d0e' : '#991b1b', 
              border: 'none', fontWeight: 800, fontSize: 9 
            }}>
              {s > 80 ? 'OPTIMAL' : s > 60 ? 'STABLE' : 'RISK'}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: 'ACTION',
      key: 'action',
      align: 'right',
      render: (text, record) => (
        <Button size="small" type="link" icon={<ThunderboltOutlined />} onClick={(e) => { e.stopPropagation(); showPatientDetails(record); }} style={{ fontWeight: 700, fontSize: 11 }}>
          Analyze Forecast
        </Button>
      ),
    },
  ];

  const categorized = getCategorizedProjections();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title">
          <h1>Health AI & Insights</h1>
          <p style={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.05em', fontWeight: 800, color: '#94a3b8' }}>
            Automated clinical risk assessment & predictive forecasting
          </p>
        </div>
        <Input 
          prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
          placeholder="Search patients..."
          style={{ width: 240, borderRadius: 6 }}
          size="small"
          value={searchText}
          onChange={e => setSearchText(e.target.value)}
        />
      </div>
      
      <Card className="glass-panel" styles={{ body: { padding: 0 } }} title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>Diagnostic Monitoring Queue</span>}>
        <Table 
          columns={columns} 
          dataSource={filteredPatients} 
          rowKey="id" 
          loading={loading} 
          pagination={{ pageSize: 10 }} 
          size="small" 
          onRow={(record) => ({
            onClick: () => showPatientDetails(record),
            style: { cursor: 'pointer' }
          })}
        />
      </Card>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ThunderboltOutlined style={{ color: 'var(--primary)' }} />
            <span style={{ fontSize: 12, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Forecast: {selectedPatient?.first_name} {selectedPatient?.last_name}</span>
          </div>
        }
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={900}
        centered
        styles={{ body: { padding: '24px', minHeight: 650 } }}
      >
        {patientData ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ height: 240 }}>
              <Row gutter={[24, 0]}>
                <Col span={10}>
                  <div style={{ textAlign: 'center', padding: '24px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9', height: 240, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <Progress 
                      type="dashboard" 
                      percent={projectedIndex !== null ? projectedIndex : patientData.overall_index} 
                      size={140} 
                      strokeColor={ (projectedIndex || patientData.overall_index) > 80 ? 'var(--success)' : (projectedIndex || patientData.overall_index) > 60 ? 'var(--primary)' : 'var(--danger)' } 
                      strokeWidth={8} 
                    />
                    <div style={{ marginTop: 12, fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Biological Integrity ({projectionDays}d)
                    </div>
                  </div>
                </Col>
                <Col span={14}>
                  <div style={{ height: 240, width: '100%', background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ResponsiveContainer width="100%" height={220}>
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={[
                          { subject: 'Metabolic', A: (projectedPillars || patientData.pillar_scores).metabolic || 0 },
                          { subject: 'Lipid', A: (projectedPillars || patientData.pillar_scores).lipid || 0 },
                          { subject: 'Liver', A: (projectedPillars || patientData.pillar_scores).liver || 0 },
                          { subject: 'Kidney', A: (projectedPillars || patientData.pillar_scores).kidney || 0 },
                          { subject: 'Nutrients', A: (projectedPillars || patientData.pillar_scores).nutrients || 0 },
                        ]}>
                          <PolarGrid stroke="#e2e8f0" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                          <Radar dataKey="A" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.3} />
                        </RadarChart>
                      </ResponsiveContainer>
                  </div>
                </Col>
              </Row>
            </div>

            <div style={{ background: '#f8fafc', padding: '16px 24px', borderRadius: 8, border: '1px solid #f1f5f9' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Temporal Projection Window</div>
                  <Tag color="blue" style={{ fontSize: 9, fontWeight: 800, borderRadius: 4, border: 'none' }}>HORIZON: {projectionDays} DAYS</Tag>
               </div>
               <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>7D</span>
                  <div style={{ flex: 1 }}>
                    <input 
                      type="range" 
                      min="7" 
                      max="365" 
                      step="7"
                      value={projectionDays} 
                      onChange={(e) => handleDaysChange(parseInt(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, padding: '0 4px' }}>
                       {['14d', '1m', '3m', '6m', '1y'].map(l => <span key={l} style={{ fontSize: 8, fontWeight: 800, color: '#cbd5e1' }}>{l.toUpperCase()}</span>)}
                    </div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>1Y</span>
               </div>
            </div>

            <div>
              <h4 style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Clinical Forecasting Engine</h4>
              <div style={{ height: 400 }}>
                {projectionsLoading ? (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', borderRadius: 8 }}>
                    <Spin size="small" tip="Recalculating Biological Future..." />
                  </div>
                ) : projections.length > 0 ? (
                  <Tabs 
                    type="card" 
                    size="small"
                    className="clinical-tabs"
                    style={{ height: '100%' }}
                    items={Object.keys(categorized).map(cat => ({
                      key: cat,
                      label: <span style={{ fontSize: 9, fontWeight: 800 }}>{cat}</span>,
                      children: (
                        <div style={{ height: 350, overflowY: 'auto', paddingRight: 8, display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 12 }}>
                          {categorized[cat].length > 0 ? categorized[cat].map((p, idx) => (
                            <div key={idx} style={{ padding: 16, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                                 <Space>
                                    <ExperimentOutlined style={{ color: 'var(--primary)' }} />
                                    <span style={{ fontWeight: 800, fontSize: 12 }}>{p.metric_name} Trajectory</span>
                                 </Space>
                                 <Tag color="blue" style={{ fontSize: 9, fontWeight: 800, border: 'none' }}>CONFIDENCE: {(p.confidence_score * 100).toFixed(0)}%</Tag>
                              </div>
                              <Row gutter={16} align="middle">
                                <Col span={8}>
                                   <Statistic title={<span style={{ fontSize: 9, fontWeight: 700 }}>CURRENT</span>} value={p.current_value} precision={1} styles={{ content: { fontSize: 18, fontWeight: 900, color: '#64748b' } }} />
                                </Col>
                                <Col span={4} style={{ textAlign: 'center' }}>
                                   <ArrowRightOutlined style={{ fontSize: 20, color: '#cbd5e1' }} />
                                </Col>
                                <Col span={8}>
                                   <Statistic 
                                      title={<span style={{ fontSize: 9, fontWeight: 700 }}>PROJECTED</span>} 
                                      value={p.predicted_value} 
                                      precision={1} 
                                      styles={{ content: { fontSize: 22, fontWeight: 900, color: p.predicted_value > p.current_value ? 'var(--danger)' : 'var(--primary)' } }} 
                                   />
                                </Col>
                              </Row>
                              <div style={{ marginTop: 12, padding: '8px 12px', background: 'white', borderRadius: 4, border: '1px solid #e2e8f0', fontSize: 11, color: '#475569', lineHeight: 1.5 }}>
                                <span style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 10 }}>AI INSIGHT:</span> {p.insight_text}
                              </div>
                            </div>
                          )) : (
                            <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 10, background: '#f8fafc', borderRadius: 8 }}>No clinical markers found for this pillar.</div>
                          )}
                        </div>
                      )
                    }))}
                  />
                ) : (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', borderRadius: 8, color: '#94a3b8', fontSize: 11, fontWeight: 600 }}>
                    Waiting for more longitudinal data to generate predictive forecast.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : <div style={{ height: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spin size="large" /></div>}
      </Modal>
    </div>
  );
};

export default Predictions;
