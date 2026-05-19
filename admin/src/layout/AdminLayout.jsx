import React, { useState, useEffect } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, Space, Badge, DatePicker } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  DashboardOutlined,
  UserOutlined,
  FileTextOutlined,
  CalendarOutlined,
  ShoppingOutlined,
  ThunderboltOutlined,
  SettingOutlined,
  LogoutOutlined,
  BellOutlined,
  RiseOutlined,
  BookOutlined
} from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDispatch, useSelector } from 'react-redux';
import { setDateRange, fetchStats } from '../store/slices/adminSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const { Header, Sider, Content } = Layout;
const { RangePicker } = DatePicker;

const AdminLayout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const dispatch = useDispatch();
  const dateRange = useSelector(state => state.admin.dateRange);
  const currentPathLabel = useSelector(state => state.admin.currentPathLabel);
  const activePatient = useSelector(state => state.patients.activePatient);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleDateChange = (dates) => {
    if (dates) {
      const start = dates[0].toISOString();
      const end = dates[1].toISOString();
      dispatch(setDateRange([start, end]));
      dispatch(fetchStats({ startDate: start, endDate: end }));
    }
  };

  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/admin/notifications');
      setNotifications(res.data.data);
    } catch (error) {
      console.error('Notification Fetch Error:', error);
    }
  };

  const notificationMenu = {
    items: notifications.length > 0 ? [
      ...notifications.map(n => ({
        key: n.id,
        label: (
          <div style={{ width: 260, padding: '4px 0' }} onClick={() => navigate('/notifications')}>
            <p style={{ margin: 0, fontWeight: 800, fontSize: 11, color: n.type === 'alert' ? '#ef4444' : 'var(--text-main)' }}>
              {n.type === 'clinical' && '🏥 '}
              {n.type === 'alert' && '⚠️ '}
              {n.type === 'payment' && '💳 '}
              {n.title}
            </p>
            <p style={{ margin: 0, fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.4, whiteSpace: 'normal' }}>{n.message}</p>
            <p style={{ margin: '4px 0 0', fontSize: 9, color: '#94a3b8', fontWeight: 700 }}>{dayjs(n.created_at).fromNow().toUpperCase()}</p>
          </div>
        )
      })),
      { type: 'divider' },
      { key: 'view-all', label: <span style={{ fontSize: 10, fontWeight: 900, textAlign: 'center', display: 'block', color: 'var(--primary)' }} onClick={() => navigate('/notifications')}>VIEW ALL ACTIVITY</span> }
    ] : [
      { key: 'empty', label: <span style={{ fontSize: 10, padding: 8 }}>NO NEW NOTIFICATIONS</span> }
    ]
  };


  const getActiveMenuKey = () => {
    const path = location.pathname;
    if (path.startsWith('/patients')) return '/patients';
    if (path.startsWith('/consultations')) return '/consultations';
    if (path.startsWith('/products')) return '/products';
    if (path.startsWith('/certifications')) return '/certifications';
    if (path.startsWith('/reports')) return '/reports';
    if (path.startsWith('/tracker')) return '/tracker';
    if (path.startsWith('/predictions')) return '/predictions';
    if (path.startsWith('/notifications')) return '/notifications';
    if (path.startsWith('/settings')) return '/settings';
    return path;
  };

  const getNavItems = () => {
    const isNutritionist = user?.role === 'nutritionist';

    const items = [
      { key: '/', icon: <DashboardOutlined style={{ fontSize: 14 }} />, label: <Link to="/">Dashboard</Link> },
      {
        key: 'grp-ops',
        label: 'Clinical Ops',
        type: 'group',
        children: [
          { key: '/patients', icon: <UserOutlined style={{ fontSize: 14 }} />, label: <Link to="/patients">Patients Directory</Link> },
          { key: '/reports', icon: <FileTextOutlined style={{ fontSize: 14 }} />, label: <Link to="/reports">Diagnostic Queue</Link> },
        ]
      },
      {
        key: 'grp-telehealth',
        label: 'Telehealth',
        type: 'group',
        children: [
          { key: '/consultations', icon: <CalendarOutlined style={{ fontSize: 14 }} />, label: <Link to="/consultations">Appointments</Link> },
        ]
      }
    ];

    if (!isNutritionist) {
      items.push(
        {
          key: 'grp-academy',
          label: 'Health & AI',
          type: 'group',
          children: [
            { key: '/predictions', icon: <ThunderboltOutlined style={{ fontSize: 14 }} />, label: <Link to="/predictions">Metabolic Forecasts</Link> },
            { key: '/certifications', icon: <BookOutlined style={{ fontSize: 14 }} />, label: <Link to="/certifications">Medical Academy</Link> },
          ]
        },
        {
          key: 'grp-store',
          label: 'Supplement Store',
          type: 'group',
          children: [
            { key: '/products', icon: <ShoppingOutlined style={{ fontSize: 14 }} />, label: <Link to="/products">Supplements Store</Link> },
            { key: '/tracker', icon: <RiseOutlined style={{ fontSize: 14 }} />, label: <Link to="/tracker">Revenue Tracker</Link> },
          ]
        },
        {
          key: 'grp-admin',
          label: 'System Admin',
          type: 'group',
          children: [
            { key: '/notifications', icon: <BellOutlined style={{ fontSize: 14 }} />, label: <Link to="/notifications">Alerts & Logs</Link> },
            { key: '/settings', icon: <SettingOutlined style={{ fontSize: 14 }} />, label: <Link to="/settings">Profile Settings</Link> },
          ]
        }
      );
    } else {
      items.push({
        key: 'grp-admin',
        label: 'System Admin',
        type: 'group',
        children: [
          { key: '/settings', icon: <SettingOutlined style={{ fontSize: 14 }} />, label: <Link to="/settings">Profile Settings</Link> },
        ]
      });
    }

    return items;
  };

  const userMenu = {
    items: [
      { key: 'profile', label: 'Profile', icon: <UserOutlined /> },
      { key: 'logout', label: 'Logout', icon: <LogoutOutlined />, onClick: handleLogout, danger: true },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed} 
        width={200}
        style={{ 
          position: 'fixed', 
          height: '100vh', 
          left: 0, 
          top: 0, 
          bottom: 0, 
          zIndex: 100,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border)'
        }}
      >
        <div style={{ 
          height: 40, 
          display: 'flex', 
          alignItems: 'center', 
          padding: '0 12px', 
          gap: 8,
          borderBottom: '1px solid var(--border)'
        }}>
          <div style={{ 
            width: 24, 
            height: 24, 
            background: 'var(--primary)', 
            borderRadius: 4, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontWeight: 'bold', 
            fontSize: 10, 
            color: 'white' 
          }}>
            <ThunderboltOutlined style={{ fontSize: 14, color: 'white' }} />
          </div>
          {!collapsed && (
            <h2 style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-main)', margin: 0 }}>
              GLPfyme admin
            </h2>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[getActiveMenuKey()]}
          items={getNavItems()}
          style={{ border: 'none', marginTop: 0 }}
          inlineIndent={16}
        />
      </Sider>
      
      <Layout style={{ marginLeft: collapsed ? 80 : 200 }}>
        <Header style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          position: 'sticky', 
          top: 0, 
          zIndex: 90,
          background: 'white',
          borderBottom: '1px solid var(--border)',
          padding: '0 16px',
          height: 40
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined style={{ fontSize: 14 }} /> : <MenuFoldOutlined style={{ fontSize: 14 }} />}
              onClick={() => setCollapsed(!collapsed)}
              size="small"
              style={{ color: 'var(--text-muted)' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Link to="/" style={{ color: 'var(--text-muted)' }}>Admin</Link>
              <span style={{ color: 'var(--text-muted)', fontSize: 12, fontWeight: 400 }}>/</span>
              <span style={{ color: 'var(--primary)' }}>
                {location.pathname.startsWith('/patients/') && activePatient?.profile
                  ? `${activePatient.profile.first_name} ${activePatient.profile.last_name}`.toUpperCase()
                  : currentPathLabel || (location.pathname.split('/').pop() || 'Dashboard').toUpperCase()}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <RangePicker 
              size="small" 
              style={{ borderRadius: 4, width: 280 }} 
              defaultValue={[dayjs(dateRange[0]), dayjs(dateRange[1])]}
              format="MMM D, YYYY"
              presets={[
                { label: 'Today', value: [dayjs().startOf('day'), dayjs().endOf('day')] },
                { label: 'Yesterday', value: [dayjs().subtract(1, 'day').startOf('day'), dayjs().subtract(1, 'day').endOf('day')] },
                { label: 'Last 7 Days', value: [dayjs().subtract(7, 'day'), dayjs()] },
                { label: 'Last 14 Days', value: [dayjs().subtract(14, 'day'), dayjs()] },
                { label: 'Last 30 Days', value: [dayjs().subtract(30, 'day'), dayjs()] },
                { label: 'Last 90 Days', value: [dayjs().subtract(90, 'day'), dayjs()] },
                { label: 'This Month', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
                { label: 'Last Month', value: [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] }
              ]}
              onChange={handleDateChange}
              allowClear={false}
            />
            <div style={{ width: 1, height: 20, background: '#e2e8f0' }} />
          </div>
          
          <Space size="middle">
            <Dropdown menu={notificationMenu} placement="bottomRight" trigger={['click']}>
              <Badge count={notifications.filter(n => !n.is_read).length} size="small" offset={[2, 2]}>
                <Button type="text" icon={<BellOutlined style={{ fontSize: 14 }} />} size="small" style={{ color: 'var(--text-muted)' }} />
              </Badge>
            </Dropdown>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                  {user?.user_metadata?.first_name ? `${user.user_metadata.first_name} ${user.user_metadata.last_name || ''}` : 'Dr. Chadha'}
                </span>
                <Avatar size={24} icon={<UserOutlined />} style={{ backgroundColor: '#f1f5f9', color: '#94a3b8' }} />
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding: '16px' }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default AdminLayout;
