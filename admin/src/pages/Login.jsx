import React, { useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      await login(values.email, values.password);
      message.success('Authorized Successfully');
      navigate('/');
    } catch (error) {
      message.error(error.response?.data?.message || 'Authorization failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#f8fafc', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      padding: 24 
    }}>
      <div style={{ width: '100%', maxWidth: 360 }}>
        {/* Daily Fresh Identity */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ 
            width: 48, 
            height: 48, 
            background: 'var(--primary)', 
            borderRadius: 8, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: 'white', 
            fontSize: 20, 
            fontWeight: 'bold', 
            margin: '0 auto 16px' 
          }}>
            DF
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 'bold', color: '#0f172a', margin: 0 }}>
            GLPFYME ADMIN
          </h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>Manage clinical operations</p>
        </div>

        {/* Clean Paper Card */}
        <div className="glass-panel" style={{ 
          padding: '32px 24px',
          background: 'white'
        }}>
          <Form
            name="login"
            layout="vertical"
            onFinish={onFinish}
            autoComplete="off"
            requiredMark={false}
          >
            <Form.Item
              name="email"
              label={<span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Email Address</span>}
              rules={[{ required: true, message: 'Please enter your email' }]}
            >
              <Input 
                prefix={<UserOutlined style={{ color: '#94a3b8', marginRight: 4 }} />} 
                placeholder="admin@glpfyme.com" 
                style={{ height: 40, borderRadius: 6 }}
              />
            </Form.Item>

            <Form.Item
              name="password"
              label={<span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Password</span>}
              rules={[{ required: true, message: 'Please enter your password' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3b8', marginRight: 4 }} />}
                placeholder="••••••••"
                style={{ height: 40, borderRadius: 6 }}
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
              <Button 
                type="primary" 
                htmlType="submit" 
                loading={loading} 
                block 
                style={{ 
                  height: 40, 
                  fontSize: 13,
                  fontWeight: 600
                }}
              >
                Sign In
              </Button>
            </Form.Item>
          </Form>
        </div>

        <div style={{ textAlign: 'center', marginTop: 24 }}>
           <p style={{ color: '#94a3b8', fontSize: 11 }}>
             © 2026 Glpfyme Corporate Systems
           </p>
        </div>
      </div>
    </div>
  );
};

export default Login;