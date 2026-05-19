import React, { useState, useEffect } from 'react';
import { Table, Tag, Button, Space, Card, Input, message } from 'antd';
import { 
  FileSearchOutlined, 
  CheckCircleOutlined, 
  SyncOutlined,
  SearchOutlined
} from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { setReports, setReportsLoading } from '../store/slices/reportsSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';

const Reports = () => {
  const dispatch = useDispatch();
  const reportsList = useSelector(state => state.reports.list);
  const loading = useSelector(state => state.reports.loading);
  const [searchText, setSearchText] = useState('');
  const dateRange = useSelector(state => state.admin.dateRange);

  useEffect(() => {
    fetchReports();
  }, [dateRange]);

  const fetchReports = async () => {
    if (reportsList.length === 0) dispatch(setReportsLoading(true));
    try {
      const response = await api.get('/admin/reports', {
        params: {
          startDate: dateRange[0],
          endDate: dateRange[1]
        }
      });
      dispatch(setReports(response.data.data));
    } catch (error) {
      message.error('Error fetching clinical reports');
    } finally {
      dispatch(setReportsLoading(false));
    }
  };

  const reports = reportsList;

  const filteredReports = reports.filter(r => {
    const searchLower = searchText.toLowerCase();
    const patientName = `${r.profiles?.first_name} ${r.profiles?.last_name}`.toLowerCase();
    const reportId = r.id.toLowerCase();
    return patientName.includes(searchLower) || reportId.includes(searchLower) || r.report_type?.toLowerCase().includes(searchLower);
  });

  const handleExportCSV = () => {
    const dataToExport = filteredReports.map(r => ({
      id: r.id,
      patient: `${r.profiles?.first_name} ${r.profiles?.last_name}`,
      status: r.status.toUpperCase(),
      date: dayjs(r.created_at).format('YYYY-MM-DD')
    }));
    const exportCols = [
      { title: 'REPORT ID', dataIndex: 'id' },
      { title: 'PATIENT', dataIndex: 'patient' },
      { title: 'STATUS', dataIndex: 'status' },
      { title: 'DATE', dataIndex: 'date' }
    ];
    exportToCSV(dataToExport, exportCols, 'clinical_reports');
  };

  const handleExportPDF = () => {
    const dataToExport = filteredReports.map(r => ({
      id: r.id,
      patient: `${r.profiles?.first_name} ${r.profiles?.last_name}`,
      status: r.status.toUpperCase(),
      date: dayjs(r.created_at).format('YYYY-MM-DD')
    }));
    const exportCols = [
      { title: 'REPORT ID', dataIndex: 'id' },
      { title: 'PATIENT', dataIndex: 'patient' },
      { title: 'STATUS', dataIndex: 'status' },
      { title: 'DATE', dataIndex: 'date' }
    ];
    exportToPDF('Clinical Reports Directory', exportCols, dataToExport);
  };

  const columns = [
    {
      title: 'REPORT ID',
      dataIndex: 'id',
      key: 'id',
      render: (id) => <span style={{ fontFamily: 'monospace', color: 'var(--primary)', fontWeight: 700 }}>#{id.slice(0, 8)}</span>
    },
    {
      title: 'PATIENT',
      dataIndex: 'profiles',
      key: 'patient',
      render: (profile) => <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{profile?.first_name} {profile?.last_name}</span>
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const colors = {
          pending: { bg: '#fef9c3', text: '#854d0e', label: 'PENDING' },
          processed: { bg: '#dcfce7', text: '#166534', label: 'PROCESSED' },
          verified: { bg: '#dbeafe', text: '#1e40af', label: 'VERIFIED' }
        };
        const cfg = colors[status] || colors.pending;
        return (
          <Tag style={{ 
            background: cfg.bg, 
            color: cfg.text,
            border: 'none',
            fontWeight: 800,
            fontSize: 9
          }}>
            {cfg.label}
          </Tag>
        );
      }
    },
    {
      title: 'DATE',
      dataIndex: 'created_at',
      key: 'date',
      render: (date) => <span style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700 }}>{dayjs(date).format('MMM D, YYYY')}</span>
    },
    {
      title: 'ACTION',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Button 
          type="link" 
          size="small"
          icon={<FileSearchOutlined />} 
          style={{ fontWeight: 600 }}
          onClick={() => {
            if (record.file_url) {
              window.open(record.file_url, '_blank');
            } else {
              message.warning('Report file not found');
            }
          }}
        >
          View
        </Button>
      )
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title">
          <h1>Clinical Reports</h1>
          <p>Diagnostic intake & biomarker validation</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Input 
            prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
            placeholder="Search by patient name or ID..."
            style={{ width: 260, borderRadius: 6 }}
            size="small"
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
          />
          <Button onClick={handleExportCSV} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: 6 }}>CSV</Button>
          <Button onClick={handleExportPDF} type="primary" size="small" style={{ fontSize: 10, fontWeight: 800, background: 'var(--primary)', border: 'none', borderRadius: 6 }}>PDF</Button>
        </div>
      </div>

      <Card className="glass-panel" styles={{ body: { padding: 0 } }} title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>Diagnostic Intake Queue</span>}>
        <Table 
          columns={columns} 
          dataSource={filteredReports} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 12 }}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Reports;
