import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Switch, Divider, Space, Avatar, message, Spin, Tabs, Table, Tag, Modal, Select } from 'antd';
import { 
  UserOutlined, 
  LockOutlined, 
  BellOutlined,
  SaveOutlined,
  ThunderboltOutlined,
  PlusOutlined,
  TeamOutlined,
  SettingOutlined
} from '@ant-design/icons';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import dayjs from 'dayjs';

const { Option } = Select;

const Settings = () => {
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [securityForm] = Form.useForm();
  const [modalForm] = Form.useForm();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  // Staff management states
  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [registering, setRegistering] = useState(false);

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  useEffect(() => {
    fetchSettings();
    if (isAdmin) {
      fetchStaff();
    }
  }, [user]);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/admin/settings');
      const { profile, settings } = response.data.data;
      form.setFieldsValue({
        email: profile.email,
        phone: profile.phone,
        first_name: profile.first_name,
        last_name: profile.last_name,
        automated_risk_flagging: settings.automated_risk_flagging,
        realtime_sync: settings.realtime_sync,
        emergency_alerts: settings.emergency_alerts,
        ai_prediction_success: settings.ai_prediction_success,
      });
    } catch (error) {
      message.error('Failed to load clinical settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchStaff = async () => {
    setStaffLoading(true);
    try {
      const response = await api.get('/admin/consultants');
      setStaff(response.data.data);
    } catch (error) {
      message.error('Failed to load clinical staff directory');
    } finally {
      setStaffLoading(false);
    }
  };

  const onFinish = async (values) => {
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        phone: values.phone,
        settings: {
          automated_risk_flagging: values.automated_risk_flagging,
          realtime_sync: values.realtime_sync,
          emergency_alerts: values.emergency_alerts,
          ai_prediction_success: values.ai_prediction_success,
        }
      });
      message.success('Clinical settings updated successfully');
    } catch (error) {
      message.error('Failed to update clinical settings');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (values) => {
    setUpdatingPassword(true);
    try {
      await api.put('/admin/settings/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      });
      message.success('Password updated successfully');
      securityForm.resetFields();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to update security credentials');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleRegisterStaff = async (values) => {
    setRegistering(true);
    try {
      await api.post('/admin/consultants', {
        first_name: values.firstName,
        last_name: values.lastName,
        email: values.email,
        phone: values.phone,
        role: values.role,
        password: values.password
      });
      message.success(`Clinical ${values.role} registered successfully!`);
      setIsModalOpen(false);
      modalForm.resetFields();
      fetchStaff();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to register clinical staff');
    } finally {
      setRegistering(false);
    }
  };

  const staffColumns = [
    {
      title: 'SPECIALIST',
      key: 'name',
      render: (text, record) => (
        <Space size="middle">
          <Avatar 
            size={32} 
            style={{ 
              backgroundColor: record.role === 'nutritionist' ? 'var(--primary-light)' : '#eff6ff', 
              color: record.role === 'nutritionist' ? 'var(--primary)' : '#1d4ed8' 
            }} 
            icon={<UserOutlined />} 
          />
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
              {record.first_name} {record.last_name || ''}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>ID: {record.id.slice(0, 8).toUpperCase()}</div>
          </div>
        </Space>
      )
    },
    {
      title: 'ROLE',
      dataIndex: 'role',
      key: 'role',
      render: (role) => {
        let color = 'default';
        if (role === 'admin' || role === 'super_admin') color = 'magenta';
        else if (role === 'doctor') color = 'blue';
        else if (role === 'nutritionist') color = 'green';
        else if (role === 'trainer') color = 'orange';
        return (
          <Tag color={color} style={{ fontWeight: 800, textTransform: 'uppercase', fontSize: 10, borderRadius: 4 }}>
            {role}
          </Tag>
        );
      }
    },
    {
      title: 'EMAIL ADDRESS',
      dataIndex: 'email',
      key: 'email',
      render: (email) => <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-main)' }}>{email}</span>
    },
    {
      title: 'CONTACT',
      dataIndex: 'phone',
      key: 'phone',
      render: (phone) => <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{phone || '—'}</span>
    },
    {
      title: 'DATE ADDED',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date) => <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{dayjs(date).format('MMM DD, YYYY')}</span>
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="Loading clinical configurations..." />
      </div>
    );
  }

  const tabItems = [
    {
      key: 'general',
      label: (
        <span style={{ fontSize: 12, fontWeight: 700 }}>
          <SettingOutlined /> GENERAL SYSTEM SETTINGS
        </span>
      ),
      children: (
        <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} style={{ width: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="page-header" style={{ marginBottom: 0 }}>
              <div className="page-title">
                <h2 style={{ fontSize: 16, margin: 0 }}>Clinical Parameters & Settings</h2>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>Configure core system features and profile options</p>
              </div>
              <Button type="primary" icon={<SaveOutlined />} htmlType="submit" loading={saving}>Save Changes</Button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Profile Section */}
              <Card className="glass-panel" title={<span style={{ fontSize: 13, fontWeight: 700 }}>Operator Profile</span>}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                   <Avatar size={64} style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }} icon={<UserOutlined />} />
                   <div>
                      <h3 style={{ margin: 0 }}>
                        {form.getFieldValue('first_name') ? `${form.getFieldValue('first_name')} ${form.getFieldValue('last_name') || ''}` : 'Dr. Chadha'}
                      </h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: 12, margin: 0, textTransform: 'uppercase', fontWeight: 700 }}>
                        {user?.role || 'Senior Clinical Administrator'}
                      </p>
                   </div>
                </div>
                <Form.Item name="email" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>AUTHORIZED EMAIL</span>}>
                  <Input placeholder="admin@glpfyme.com" disabled style={{ borderRadius: 6 }} />
                </Form.Item>
                <Form.Item name="phone" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>CONTACT NUMBER</span>}>
                  <Input placeholder="+91 98765 43210" style={{ borderRadius: 6 }} />
                </Form.Item>
              </Card>

              {/* AI & Clinical Config */}
              <Card className="glass-panel" title={<span style={{ fontSize: 13, fontWeight: 700 }}>AI & Clinical Logic</span>}>
                <Space direction="vertical" style={{ width: '100%' }} size="large">
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                         <div style={{ fontWeight: 600 }}>Automated Risk Flagging</div>
                         <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Flag cases where Health Index falls below 60</div>
                      </div>
                      <Form.Item name="automated_risk_flagging" valuePropName="checked" style={{ margin: 0 }}>
                         <Switch />
                      </Form.Item>
                   </div>
                   <Divider style={{ margin: 0 }} />
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                         <div style={{ fontWeight: 600 }}>Real-time Sync</div>
                         <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Synchronize mobile app logs every 5 minutes</div>
                      </div>
                      <Form.Item name="realtime_sync" valuePropName="checked" style={{ margin: 0 }}>
                         <Switch />
                      </Form.Item>
                   </div>
                   <Divider style={{ margin: 0 }} />
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                         <div style={{ fontWeight: 600 }}>Daily Fresh DNA Integration</div>
                         <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Sync brand tokens with the primary website</div>
                      </div>
                      <Switch defaultChecked disabled />
                   </div>
                </Space>
              </Card>

              {/* Security Section */}
              <Card className="glass-panel" title={<span style={{ fontSize: 13, fontWeight: 700 }}>Security & Credentials</span>}>
                 <Form form={securityForm} layout="vertical" onFinish={handleUpdatePassword} requiredMark={false}>
                    <Form.Item name="currentPassword" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>CURRENT PASSWORD</span>} rules={[{ required: true, message: 'Please enter your current password' }]}>
                      <Input.Password prefix={<LockOutlined />} placeholder="••••••••" style={{ borderRadius: 6 }} />
                    </Form.Item>
                    <Form.Item name="newPassword" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>NEW PASSWORD</span>} rules={[{ required: true, message: 'Please enter your new password' }]}>
                      <Input.Password prefix={<LockOutlined />} placeholder="••••••••" style={{ borderRadius: 6 }} />
                    </Form.Item>
                    <Button type="default" htmlType="submit" loading={updatingPassword} style={{ fontSize: 11, fontWeight: 700, borderRadius: 6 }}>UPDATE SECURITY KEY</Button>
                 </Form>
              </Card>

              {/* Notifications */}
              <Card className="glass-panel" title={<span style={{ fontSize: 13, fontWeight: 700 }}>Notifications Hub</span>}>
                 <Space direction="vertical" style={{ width: '100%' }} size="large">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <BellOutlined style={{ color: 'var(--primary)' }} />
                          <div style={{ fontWeight: 600 }}>Emergency Alerts</div>
                       </div>
                       <Form.Item name="emergency_alerts" valuePropName="checked" style={{ margin: 0 }}>
                          <Switch />
                       </Form.Item>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <ThunderboltOutlined style={{ color: '#6366f1' }} />
                          <div style={{ fontWeight: 600 }}>AI Prediction Success</div>
                       </div>
                       <Form.Item name="ai_prediction_success" valuePropName="checked" style={{ margin: 0 }}>
                          <Switch />
                       </Form.Item>
                    </div>
                 </Space>
              </Card>
            </div>
          </div>
        </Form>
      )
    }
  ];

  if (isAdmin) {
    tabItems.push({
      key: 'staff',
      label: (
        <span style={{ fontSize: 12, fontWeight: 700 }}>
          <TeamOutlined /> CLINICAL STAFF DIRECTORY
        </span>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="page-header" style={{ marginBottom: 0 }}>
            <div className="page-title">
              <h2 style={{ fontSize: 16, margin: 0 }}>Clinical Specialist Directory</h2>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>Manage access, schedules, and designations for doctors and nutritionists</p>
            </div>
            <Button 
              type="primary" 
              icon={<PlusOutlined />} 
              onClick={() => setIsModalOpen(true)}
              style={{ borderRadius: 6 }}
            >
              Register Specialist
            </Button>
          </div>

          <Card className="glass-panel" bodyStyle={{ padding: 0 }}>
            <Table
              columns={staffColumns}
              dataSource={staff}
              loading={staffLoading}
              rowKey="id"
              pagination={{ pageSize: 8 }}
              style={{ fontSize: 12 }}
            />
          </Card>

          {/* Register Modal */}
          <Modal
            title={<span style={{ fontWeight: 800, fontSize: 14 }}>REGISTER NEW CLINICAL SPECIALIST</span>}
            open={isModalOpen}
            onCancel={() => setIsModalOpen(false)}
            footer={null}
            destroyOnClose
            width={480}
            centered
          >
            <Form
              form={modalForm}
              layout="vertical"
              onFinish={handleRegisterStaff}
              requiredMark={false}
              style={{ marginTop: 16 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Form.Item
                  name="firstName"
                  label={<span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>FIRST NAME</span>}
                  rules={[{ required: true, message: 'Required' }]}
                >
                  <Input placeholder="John" style={{ borderRadius: 6 }} />
                </Form.Item>
                <Form.Item
                  name="lastName"
                  label={<span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>LAST NAME</span>}
                  rules={[{ required: true, message: 'Required' }]}
                >
                  <Input placeholder="Doe" style={{ borderRadius: 6 }} />
                </Form.Item>
              </div>

              <Form.Item
                name="email"
                label={<span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>EMAIL ADDRESS</span>}
                rules={[
                  { required: true, message: 'Required' },
                  { type: 'email', message: 'Enter a valid email' }
                ]}
              >
                <Input placeholder="doctor.doe@glpfyme.com" style={{ borderRadius: 6 }} />
              </Form.Item>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Form.Item
                  name="phone"
                  label={<span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>PHONE NUMBER</span>}
                >
                  <Input placeholder="+91 XXXXX XXXXX" style={{ borderRadius: 6 }} />
                </Form.Item>

                <Form.Item
                  name="role"
                  label={<span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>CLINICAL DESIGNATION</span>}
                  rules={[{ required: true, message: 'Required' }]}
                  initialValue="nutritionist"
                >
                  <Select style={{ borderRadius: 6 }}>
                    <Option value="nutritionist">Nutritionist</Option>
                    <Option value="doctor">Doctor / Physician</Option>
                    <Option value="trainer">Fitness Trainer</Option>
                    <Option value="lifestyle">Lifestyle Coach</Option>
                  </Select>
                </Form.Item>
              </div>

              <Form.Item
                name="password"
                label={<span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>TEMPORARY PASSWORD</span>}
                rules={[{ required: true, min: 6, message: 'Must be at least 6 characters' }]}
              >
                <Input.Password placeholder="••••••••" style={{ borderRadius: 6 }} />
              </Form.Item>

              <Divider style={{ margin: '16px 0' }} />

              <Space style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button onClick={() => setIsModalOpen(false)} style={{ borderRadius: 6 }}>Cancel</Button>
                <Button type="primary" htmlType="submit" loading={registering} style={{ borderRadius: 6 }}>
                  Register Staff Member
                </Button>
              </Space>
            </Form>
          </Modal>
        </div>
      )
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title">
          <h1>System Administration</h1>
          <p>Manage system credentials, clinical workflows, and practitioners directory</p>
        </div>
      </div>

      <Card className="glass-panel" bodyStyle={{ padding: '8px 16px 16px' }}>
        <Tabs 
          activeKey={activeTab} 
          onChange={setActiveTab} 
          items={tabItems} 
          style={{ width: '100%' }}
        />
      </Card>
    </div>
  );
};

export default Settings;
