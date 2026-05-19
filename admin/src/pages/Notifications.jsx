import React, { useState, useEffect } from 'react';
import { Table, Card, Tag, Typography, message, Space, Button, Modal, Form, Input, Select } from 'antd';
import { 
  BellOutlined, 
  CheckCircleOutlined, 
  InfoCircleOutlined,
  AlertOutlined,
  NotificationOutlined,
  PlusOutlined,
  SendOutlined
} from '@ant-design/icons';
import api from '../api/api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const { Text } = Typography;
const { Option } = Select;

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingPatients, setFetchingPatients] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchNotifications();
    fetchPatients(''); // Initial fetch of recent patients
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/notifications');
      setNotifications(res.data.data);
    } catch (error) {
      message.error('Error fetching notifications');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async (search = '') => {
    setFetchingPatients(true);
    try {
      const res = await api.get(`/admin/patients?search=${search}`);
      setPatients(res.data.data);
    } catch (error) {
      console.error('Error fetching patients');
    } finally {
      setFetchingPatients(false);
    }
  };

  // Debounced search handler
  let searchTimeout;
  const handleSearch = (value) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      fetchPatients(value);
    }, 500);
  };

  const handleSendNotification = async (values) => {
    try {
      setLoading(true);
      await api.post('/admin/notifications', values);
      message.success('Push notification sent successfully');
      setIsModalOpen(false);
      form.resetFields();
      fetchNotifications();
    } catch (error) {
      message.error('Failed to send notification');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.put(`/admin/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (error) {
      message.error('Error updating notification');
    }
  };

  const columns = [
    {
      title: 'STATUS',
      dataIndex: 'is_read',
      key: 'status',
      width: 80,
      render: (isRead, record) => (
        <Space>
          {!isRead && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)' }} />}
          {isRead ? <CheckCircleOutlined style={{ color: '#94a3b8' }} /> : <NotificationOutlined style={{ color: 'var(--primary)' }} />}
        </Space>
      )
    },
    {
      title: 'TYPE',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type) => (
        <Tag style={{ 
          fontSize: 9, 
          fontWeight: 900, 
          border: 'none',
          background: type === 'alert' ? '#fee2e2' : type === 'clinical' ? '#dcfce7' : '#f1f5f9',
          color: type === 'alert' ? '#ef4444' : type === 'clinical' ? '#16a34a' : '#64748b'
        }}>
          {type?.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'NOTIFICATION',
      dataIndex: 'title',
      key: 'notification',
      render: (title, record) => (
        <div>
          <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--text-main)' }}>{title}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{record.message}</div>
        </div>
      )
    },
    {
      title: 'TIME',
      dataIndex: 'created_at',
      key: 'time',
      width: 150,
      render: (date) => (
        <Text style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700 }}>
          {dayjs(date).fromNow().toUpperCase()}
        </Text>
      )
    },
    {
      title: 'ACTION',
      key: 'action',
      width: 100,
      render: (_, record) => !record.is_read && (
        <Button 
          size="small" 
          type="text" 
          onClick={() => markAsRead(record.id)}
          style={{ fontSize: 10, fontWeight: 900, color: 'var(--primary)' }}
        >
          MARK READ
        </Button>
      )
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title">
          <h1>Notification Center</h1>
          <p style={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.05em', fontWeight: 800, color: '#94a3b8' }}>
            Clinical alerts and system communication history
          </p>
        </div>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={() => setIsModalOpen(true)}
          style={{ fontWeight: 800, borderRadius: 6, height: 36, textTransform: 'uppercase', fontSize: 11 }}
        >
          Send Notification
        </Button>
      </div>

      <Card className="glass-panel" styles={{ body: { padding: 0 } }}>
        <Table 
          columns={columns} 
          dataSource={notifications} 
          rowKey="id" 
          loading={loading}
          size="small"
          pagination={{ pageSize: 15 }}
        />
      </Card>

      <Modal
        title={
          <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 16 }}>
            <span style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 900, color: 'var(--primary)', letterSpacing: '0.1em' }}>Communication Hub</span>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>Create Push Notification</h2>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText="DISPATCH ALERT"
        okButtonProps={{ loading, icon: <SendOutlined />, style: { fontWeight: 800, height: 40, borderRadius: 6 } }}
        cancelButtonProps={{ style: { fontWeight: 700, height: 40, borderRadius: 6 } }}
        width={500}
        centered
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSendNotification}>
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 20 }}>
            <Form.Item name="user_id" label={<span style={{ fontSize: 10, fontWeight: 900, color: '#64748b' }}>SEARCH RECIPIENT (BY NAME OR EMAIL)</span>} rules={[{ required: true }]}>
              <Select 
                placeholder="Start typing patient name..." 
                showSearch 
                filterOption={false}
                onSearch={handleSearch}
                loading={fetchingPatients}
                style={{ width: '100%' }}
                size="large"
              >
                {patients.map(p => (
                  <Option key={p.id} value={p.id}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{p.first_name} {p.last_name}</span>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>{p.email}</span>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
            
            <Form.Item name="type" label={<span style={{ fontSize: 10, fontWeight: 900, color: '#64748b' }}>ALERT CLASSIFICATION</span>} rules={[{ required: true }]} initialValue="info" style={{ marginBottom: 0 }}>
              <Select size="large">
                <Option value="info">💬 SYSTEM INFO</Option>
                <Option value="clinical">🏥 CLINICAL UPDATE</Option>
                <Option value="alert">⚠️ URGENT ALERT</Option>
                <Option value="payment">💳 PAYMENT REQUEST</Option>
              </Select>
            </Form.Item>
          </div>

          <div style={{ padding: '0 4px' }}>
            <Form.Item name="title" label={<span style={{ fontSize: 10, fontWeight: 900, color: '#64748b' }}>NOTIFICATION HEADLINE</span>} rules={[{ required: true }]}>
              <Input placeholder="e.g., Blood Report Analyzed" size="large" />
            </Form.Item>

            <Form.Item name="message" label={<span style={{ fontSize: 10, fontWeight: 900, color: '#64748b' }}>DETAILED MESSAGE BODY</span>} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
              <Input.TextArea rows={4} placeholder="Compose your clinical message here..." style={{ borderRadius: 6 }} />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default Notifications;
