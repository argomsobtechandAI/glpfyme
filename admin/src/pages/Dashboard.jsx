import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  ArrowRight,
  Plus,
  X
} from 'lucide-react';
import { Modal, Form, Input, message, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchStats } from '../store/slices/adminSlice';
import { setReports, setReportsLoading } from '../store/slices/reportsSlice';
import { setActivePatient } from '../store/slices/patientsSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const StatsCard = ({ title, value, icon: Icon, color, loading, onClick }) => (
  <div className="glass-panel stat-card" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default', transition: 'all 0.2s ease-in-out' }}>
    <div className="stat-icon" style={{ background: `${color}15`, color: color }}>
      <Icon size={16} />
    </div>
    <div style={{ flex: 1 }}>
      <h3 style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</h3>
      {loading ? (
        <div style={{ height: '20px', width: '60px', background: '#f1f5f9', borderRadius: '4px', marginTop: '4px' }} />
      ) : (
        <p style={{ fontSize: '18px', fontWeight: '900', color: 'var(--text-main)', marginTop: '2px' }}>{value}</p>
      )}
    </div>
  </div>
);

const Dashboard = () => {
  const dispatch = useDispatch();
  const { stats, loading, dateRange } = useSelector(state => state.admin);
  const reportsList = useSelector(state => state.reports.list);
  const reportsLoading = useSelector(state => state.reports.loading);
  const recentActivity = reportsList.slice(0, 5);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchStats({ startDate: dateRange[0], endDate: dateRange[1] }));
    fetchRecentActivity();
  }, [dateRange, dispatch]);

  const fetchRecentActivity = async () => {
    if (reportsList.length === 0) dispatch(setReportsLoading(true));
    try {
      const res = await api.get('/admin/reports');
      dispatch(setReports(res.data.data));
    } catch (error) {
      console.error('Recent Activity Error:', error);
    } finally {
      dispatch(setReportsLoading(false));
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 12 }}>
        <div className="page-title">
          <h1>Overview</h1>
          <p style={{ fontSize: 10, textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.05em', color: '#94a3b8' }}>
            Clinical status and system intelligence
          </p>
        </div>
        <div className="page-actions">
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom: 12 }}>
        <StatsCard title="Total Patients" value={stats.patients} icon={Users} color="#10b981" loading={loading} onClick={() => navigate('/patients')} />
        <StatsCard title="Today's Bookings" value={stats.bookings} icon={Calendar} color="#f59e0b" loading={loading} onClick={() => navigate('/consultations')} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 1.2fr', gap: '12px' }}>
        <div className="glass-panel" style={{ padding: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', color: '#94a3b8', margin: 0 }}>Live Activity Feed</h3>
            <button className="btn-compact" style={{ fontSize: '10px', padding: '4px 8px', fontWeight: 700 }} onClick={() => navigate('/reports')}>
              View All <ArrowRight size={12} />
            </button>
          </div>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>S.NO</th>
                  <th>PATIENT</th>
                  <th>TYPE</th>
                  <th style={{ textAlign: 'center' }}>STATUS</th>
                  <th style={{ textAlign: 'right' }}>TIME</th>
                </tr>
              </thead>
              <tbody>
                {loading || reportsLoading ? (
                   <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40 }}><Spin size="small" /></td></tr>
                ) : recentActivity.length > 0 ? (
                  recentActivity.map((act, i) => (
                    <tr key={act.id} onClick={() => {
                      dispatch(setActivePatient({
                        profile: act.profiles || { first_name: '', last_name: '', email: '' },
                        scores: [],
                        metrics: [],
                        lifestyle: [],
                        food: [],
                        reports: [],
                        projections: []
                      }));
                      navigate(`/patients/${act.user_id}`);
                    }} style={{ cursor: 'pointer' }}>
                      <td>{i + 1}</td>
                      <td style={{ fontWeight: '700' }}>{act.profiles?.first_name} {act.profiles?.last_name}</td>
                      <td><span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>{act.report_type || 'Full Bio'}</span></td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`badge badge-${act.status === 'processed' ? 'active' : 'pending'}`}>
                          {act.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: '10px', fontWeight: 700 }}>
                        {dayjs(act.created_at).fromNow()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>No recent clinical activity</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 0 }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
             <h3 style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', color: '#94a3b8', margin: 0 }}>Clinical Insights</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12 }}>
            <div style={{ padding: '12px', background: '#f0fdf4', borderRadius: '4px', borderLeft: '3px solid var(--success)' }}>
               <p style={{ fontSize: '10px', fontWeight: '900', color: '#166534', textTransform: 'uppercase', marginBottom: 4 }}>System Healthy</p>
               <p style={{ fontSize: '11px', color: '#15803d', fontWeight: 500 }}>All clinical synchronizations are active. 24h stability 100%.</p>
            </div>
            {stats.reports > 0 && (
              <div style={{ padding: '12px', background: '#fffbeb', borderRadius: '4px', borderLeft: '3px solid #f59e0b' }}>
                 <p style={{ fontSize: '10px', fontWeight: '900', color: '#92400e', textTransform: 'uppercase', marginBottom: 4 }}>Queue Alert</p>
                 <p style={{ fontSize: '11px', color: '#b45309', fontWeight: 500 }}>{stats.reports} reports pending AI validation. Action required.</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
