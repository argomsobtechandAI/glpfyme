import React, { useState, useEffect } from 'react';
import { Table, Card, Row, Col, Statistic, Tag, message, Typography, Space } from 'antd';
import { 
  DollarOutlined, 
  ArrowUpOutlined, 
  TransactionOutlined,
  CreditCardOutlined
} from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { setFinancials, setPaymentsLoading } from '../store/slices/paymentsSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';
import { Button } from 'antd';

const { Title, Text } = Typography;

const Payments = () => {
  const dispatch = useDispatch();
  const data = useSelector(state => state.payments.financials);
  const loading = useSelector(state => state.payments.loading);
  const dateRange = useSelector(state => state.admin.dateRange);

  useEffect(() => {
    fetchFinancials();
  }, [dateRange]);

  const fetchFinancials = async () => {
    if (!data.transactions || data.transactions.length === 0) dispatch(setPaymentsLoading(true));
    try {
      const response = await api.get('/admin/financials', {
        params: {
          startDate: dateRange[0],
          endDate: dateRange[1]
        }
      });
      dispatch(setFinancials(response.data.data));
    } catch (error) {
      message.error('Error fetching financial data');
    } finally {
      dispatch(setPaymentsLoading(false));
    }
  };

  const columns = [
    {
      title: 'TRANSACTION ID',
      dataIndex: 'gateway_payment_id',
      key: 'id',
      render: (id) => <Text code style={{ fontSize: 10 }}>{id || 'MANUAL_TX'}</Text>
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => <Text style={{ fontWeight: 800 }}>₹{amount.toLocaleString()}</Text>
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag style={{ 
          background: status === 'success' ? '#dcfce7' : '#fee2e2', 
          color: status === 'success' ? '#166534' : '#991b1b',
          border: 'none',
          fontWeight: 800,
          fontSize: 9
        }}>
          {status.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'DATE',
      dataIndex: 'created_at',
      key: 'date',
      render: (date) => <Text style={{ fontSize: 10, color: '#64748b', fontWeight: 700 }}>{dayjs(date).format('MMM D, YYYY HH:mm')}</Text>
    }
  ];

  const handleExportCSV = () => {
    const dataToExport = (data.transactions || []).map(t => ({
      id: t.gateway_payment_id || 'MANUAL_TX',
      amount: t.amount,
      status: t.status.toUpperCase(),
      date: dayjs(t.created_at).format('YYYY-MM-DD')
    }));
    const exportCols = [
      { title: 'TRANSACTION ID', dataIndex: 'id' },
      { title: 'AMOUNT', dataIndex: 'amount' },
      { title: 'STATUS', dataIndex: 'status' },
      { title: 'DATE', dataIndex: 'date' }
    ];
    exportToCSV(dataToExport, exportCols, 'financial_ledger');
  };

  const handleExportPDF = () => {
    const dataToExport = (data.transactions || []).map(t => ({
      id: t.gateway_payment_id || 'MANUAL_TX',
      amount: t.amount,
      status: t.status.toUpperCase(),
      date: dayjs(t.created_at).format('YYYY-MM-DD')
    }));
    const exportCols = [
      { title: 'TRANSACTION ID', dataIndex: 'id' },
      { title: 'AMOUNT', dataIndex: 'amount' },
      { title: 'STATUS', dataIndex: 'status' },
      { title: 'DATE', dataIndex: 'date' }
    ];
    exportToPDF('Financial Transaction Ledger', exportCols, dataToExport);
  };

  const exportActions = (
    <Space>
      <Button onClick={handleExportCSV} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: 4 }}>CSV</Button>
      <Button onClick={handleExportPDF} type="primary" size="small" style={{ fontSize: 10, fontWeight: 800, background: 'var(--primary)', border: 'none', borderRadius: 4 }}>PDF</Button>
    </Space>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title">
          <h1>Financial Monitor</h1>
          <p style={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.05em', fontWeight: 800, color: '#94a3b8' }}>
            Revenue analytics and transaction verification hub
          </p>
        </div>
      </div>

      <Row gutter={12}>
        <Col span={8}>
          <Card className="glass-panel stat-card" styles={{ body: { padding: '16px' } }}>
            <Statistic
              title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', color: '#94a3b8' }}>Total Revenue</span>}
              value={data.totalRevenue}
              precision={2}
              prefix="₹"
              styles={{ content: { fontSize: 24, fontWeight: 900, color: 'var(--primary)' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="glass-panel stat-card" styles={{ body: { padding: '16px' } }}>
            <Statistic
              title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', color: '#94a3b8' }}>Success Rate</span>}
              value={data.successRate}
              precision={1}
              suffix="%"
              styles={{ content: { fontSize: 24, fontWeight: 900, color: '#10b981' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="glass-panel stat-card" styles={{ body: { padding: '16px' } }}>
            <Statistic
              title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', color: '#94a3b8' }}>Avg Transaction</span>}
              value={data.totalRevenue / (data.transactions?.filter(t => t.status === 'success').length || 1)}
              precision={2}
              prefix="₹"
              styles={{ content: { fontSize: 24, fontWeight: 900, color: '#3b82f6' } }}
            />
          </Card>
        </Col>
      </Row>

      <Card className="glass-panel" styles={{ body: { padding: 0 } }} title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>Master Transaction Ledger</span>} extra={exportActions}>
        <Table 
          columns={columns} 
          dataSource={data.transactions} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 12 }}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Payments;
