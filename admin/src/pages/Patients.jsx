import React, { useState, useEffect } from 'react';
import { Search, Plus, Eye, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal, Form, Input, message } from 'antd';
import { useDispatch, useSelector } from 'react-redux';
import { setPatients, setPatientsLoading, setActivePatient } from '../store/slices/patientsSlice';
import api from '../api/api';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';

const Patients = () => {
  const dispatch = useDispatch();
  const patientsList = useSelector(state => state.patients.list);
  const loading = useSelector(state => state.patients.loading);
  const [search, setSearch] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    if (patientsList.length === 0) dispatch(setPatientsLoading(true));
    try {
      const response = await api.get('/admin/patients');
      dispatch(setPatients(response.data.data));
    } catch (error) {
      console.error('Patient Load Error:', error);
    } finally {
      dispatch(setPatientsLoading(false));
    }
  };

  const filteredPatients = patientsList.filter(p => 
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filteredPatients.length / pageSize);
  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const patientColumns = [
    { title: 'PATIENT PROFILE', dataIndex: 'name' },
    { title: 'EMAIL', dataIndex: 'email' },
    { title: 'HEALTH INDEX', dataIndex: 'latest_score' },
  ];

  const handleExportCSV = () => {
    const dataToExport = filteredPatients.map(p => ({
      name: `${p.first_name} ${p.last_name}`,
      email: p.email,
      latest_score: p.latest_score || '--'
    }));
    exportToCSV(dataToExport, patientColumns, 'patients_list');
  };

  const handleExportPDF = () => {
    const dataToExport = filteredPatients.map(p => ({
      name: `${p.first_name} ${p.last_name}`,
      email: p.email,
      latest_score: p.latest_score || '--'
    }));
    exportToPDF('Patients Directory', patientColumns, dataToExport);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div className="page-title">
          <h1>Patients</h1>
          <p>Clinical Directory And Health Records</p>
        </div>
        <div className="page-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
             <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
             <input 
                type="text" 
                placeholder="Search..." 
                className="btn-compact" 
                style={{ paddingLeft: '32px', width: '200px', cursor: 'text' }}
                onChange={e => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
             />
          </div>
          <button onClick={handleExportCSV} className="btn-compact" style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'white', color: 'var(--primary)', border: '1px solid var(--primary)', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
            CSV
          </button>
          <button onClick={handleExportPDF} className="btn-compact" style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--primary)', color: 'white', border: 'none', fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
            PDF
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '0' }}>
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>S.NO</th>
                <th>PATIENT PROFILE</th>
                <th style={{ textAlign: 'center' }}>HEALTH INDEX</th>
                <th style={{ textAlign: 'center' }}>STATUS</th>
                <th style={{ textAlign: 'right' }}>MONITORING</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(10)].map((_, i) => (
                  <tr key={i}><td colSpan="5" style={{ padding: '12px' }}><div style={{ height: '14px', background: '#f1f5f9', borderRadius: '4px', animation: 'pulse 1.5s infinite' }} /></td></tr>
                ))
              ) : paginatedPatients.map((p, i) => (
                <tr 
                  key={p.id} 
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    dispatch(setActivePatient({
                      profile: p,
                      scores: [],
                      metrics: [],
                      lifestyle: [],
                      food: [],
                      reports: [],
                      projections: []
                    }));
                    navigate(`/patients/${p.id}`);
                  }}
                >
                  <td style={{ fontWeight: '800', color: '#94a3b8', fontSize: 10 }}>{(currentPage - 1) * pageSize + i + 1}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: 10 }}>
                         {p.first_name[0]}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '800', fontSize: 13, color: 'var(--text-main)' }}>{p.first_name} {p.last_name}</span>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>{p.email}</span>
                      </div>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <span style={{ fontWeight: '900', fontSize: 16, color: p.latest_score > 80 ? 'var(--success)' : p.latest_score > 60 ? 'var(--warning)' : 'var(--danger)' }}>
                        {p.latest_score || '--'}
                      </span>
                      <span style={{ fontSize: 8, fontWeight: 800, color: '#94a3b8' }}>INDEX</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ 
                      fontSize: 8, 
                      fontWeight: 900, 
                      padding: '2px 8px', 
                      borderRadius: 10,
                      background: p.latest_score > 60 ? '#dcfce7' : '#fee2e2',
                      color: p.latest_score > 60 ? '#166534' : '#991b1b'
                    }}>
                      {p.latest_score > 60 ? 'HEALTHY' : 'AT RISK'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                       <button 
                        className="btn-compact" 
                        style={{ padding: '6px 12px', fontSize: '10px', fontWeight: 900, background: 'var(--primary)', color: 'white', border: 'none' }} 
                       >
                          VIEW PROFILE
                       </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <button 
                className="btn-compact" 
                disabled={currentPage === 1}
                onClick={(e) => { e.stopPropagation(); setCurrentPage(p => Math.max(1, p - 1)); }}
                style={{ opacity: currentPage === 1 ? 0.5 : 1, cursor: currentPage === 1 ? 'not-allowed' : 'pointer', background: 'white', border: '1px solid var(--border)', fontSize: 10, fontWeight: 800 }}
              >
                Previous
              </button>
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)' }}>
                PAGE {currentPage} OF {totalPages}
              </span>
              <button 
                className="btn-compact" 
                disabled={currentPage === totalPages}
                onClick={(e) => { e.stopPropagation(); setCurrentPage(p => Math.min(totalPages, p + 1)); }}
                style={{ opacity: currentPage === totalPages ? 0.5 : 1, cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', background: 'white', border: '1px solid var(--border)', fontSize: 10, fontWeight: 800 }}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Patients;
