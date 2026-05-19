import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import {
  LayoutDashboard,
  ChefHat,
  Video,
  TrendingUp,
  FileCheck,
  Settings,
  LogOut,
  UserCheck,
  ShieldAlert
} from 'lucide-react';

export const PortalLayout = ({ children }) => {
  const { user, profile } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { name: 'Food Diary', path: '/food-diary', icon: <ChefHat size={18} /> },
    { name: 'Video Consults', path: '/consultations', icon: <Video size={18} /> },
    { name: 'Vitals Tracker', path: '/vitals-tracker', icon: <TrendingUp size={18} /> },
    { name: 'Lab Diagnostics', path: '/lab-reports', icon: <FileCheck size={18} /> },
    { name: 'Target Preferences', path: '/profile', icon: <Settings size={18} /> },
  ];

  const initials = `${user?.first_name?.[0] || 'A'}${user?.last_name?.[0] || 'R'}`.toUpperCase();

  return (
    <div className="app-container">
      {/* Dynamic Glass-morphic Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.brandRow}>
          <div style={styles.brandCircle}>
            <UserCheck size={16} color="#fff" />
          </div>
          <span style={styles.brandName}>GLPFYME</span>
        </div>

        <nav style={styles.navMenu}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{
                  ...styles.navItem,
                  ...(isActive ? styles.navItemActive : {}),
                }}
              >
                <span style={isActive ? styles.iconActive : styles.iconInactive}>
                  {item.icon}
                </span>
                <span style={styles.navItemText}>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div style={styles.sidebarFooter}>
          <div style={styles.securitySeal}>
            <ShieldAlert size={14} color="var(--primary)" />
            <span>HIPAA SECURE DESK</span>
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn}>
            <LogOut size={16} />
            <span>Logout Session</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Viewport */}
      <main className="main-content">
        <header style={styles.header}>
          <div style={styles.headerTitleColumn}>
            <span style={styles.headerWelcome}>Welcome back,</span>
            <span style={styles.headerName}>
              {user?.first_name || 'Patient'} {user?.last_name || ''}
            </span>
          </div>

          <div style={styles.headerRight}>
            <div style={styles.clinicalStatus}>
              <div style={styles.statusDot} />
              <span>Metabolic Sync: Active</span>
            </div>
            <div style={styles.avatar}>
              {initials}
            </div>
          </div>
        </header>

        <div style={styles.pageBody}>
          {children}
        </div>
      </main>
    </div>
  );
};

const styles = {
  sidebar: {
    width: 'var(--sidebar-width)',
    height: '100vh',
    position: 'fixed',
    top: 0,
    left: 0,
    backgroundColor: 'var(--bg-sidebar)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    padding: '24px 0',
    zIndex: 100,
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '0 24px',
    marginBottom: '32px',
  },
  brandCircle: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 10px rgba(27, 139, 59, 0.3)',
  },
  brandName: {
    fontFamily: "'Outfit', sans-serif",
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-main)',
    letterSpacing: '0.05em',
  },
  navMenu: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    flex: 1,
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    height: '40px',
    margin: '2px 16px',
    padding: '0 16px',
    borderRadius: '8px',
    border: 'none',
    background: 'none',
    color: 'var(--text-muted)',
    fontSize: '13px',
    fontWeight: '600',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.15s ease-in-out',
  },
  navItemActive: {
    backgroundColor: 'rgba(27, 139, 59, 0.08)',
    color: 'var(--primary)',
    fontWeight: '700',
  },
  iconActive: {
    color: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
  },
  iconInactive: {
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
  },
  navItemText: {
    fontFamily: "'Inter', sans-serif",
  },
  sidebarFooter: {
    padding: '0 16px',
    marginTop: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  securitySeal: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary-light)',
    padding: '8px',
    borderRadius: '8px',
    fontSize: '10px',
    fontWeight: '800',
    color: 'var(--primary)',
    letterSpacing: '0.05em',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    height: '38px',
    width: '100%',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    backgroundColor: 'white',
    color: 'var(--danger)',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  header: {
    height: 'var(--header-height)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
  },
  headerTitleColumn: {
    display: 'flex',
    flexDirection: 'column',
  },
  headerWelcome: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontWeight: '500',
  },
  headerName: {
    fontFamily: "'Outfit', sans-serif",
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text-main)',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  clinicalStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'white',
    border: '1px solid var(--border)',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '600',
    color: 'var(--text-muted)',
  },
  statusDot: {
    width: '6px',
    height: '6px',
    borderRadius: '3px',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 8px var(--success)',
  },
  avatar: {
    width: '36px',
    height: '36px',
    borderRadius: '18px',
    backgroundColor: 'var(--primary-light)',
    color: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: '800',
    border: '1px solid rgba(27, 139, 59, 0.2)',
  },
  pageBody: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
};
