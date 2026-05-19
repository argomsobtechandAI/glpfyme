import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure } from '../store/slices/authSlice';
import { api } from '../services/api';
import { Shield, Sparkles, LogIn, Lock, Mail, User, Phone, ArrowLeft } from 'lucide-react';

export const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  // Core Authentication states
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [localSuccess, setLocalSuccess] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    dispatch(loginStart());

    try {
      const response = await api.auth.login(email, password);
      if (response.success && response.data) {
        const { user, session } = response.data;
        
        const mockUser = {
          id: user.id,
          email: user.email,
          first_name: user.user_metadata?.first_name || 'Patient',
          last_name: user.user_metadata?.last_name || '',
          role: user.role || 'patient',
        };

        const mockProfile = {
          target_weight: user.user_metadata?.target_weight || 70.0,
          daily_calories_target: user.user_metadata?.daily_calories_target || 2000,
          daily_water_target: user.user_metadata?.daily_water_target || 3000,
          daily_steps_target: user.user_metadata?.daily_steps_target || 10000,
          daily_sleep_target: user.user_metadata?.daily_sleep_target || 8.0,
        };

        dispatch(loginSuccess({
          token: session.access_token,
          user: mockUser,
          profile: mockProfile,
        }));

        navigate('/dashboard');
      } else {
        dispatch(loginFailure(response.message || 'Authentication failed'));
      }
    } catch (err) {
      console.error('❌ [AUTH ERROR]:', err);
      const errMsg = err.response?.data?.message || 'Connection refused. Ensure backend is active.';
      dispatch(loginFailure(errMsg));
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!email || !password || !firstName || !lastName) return;

    dispatch(loginStart());

    try {
      const response = await api.auth.register(email, password, firstName, lastName, phone);
      if (response.success) {
        setLocalSuccess('Registration successful! Launching workspace...');
        
        // Auto-login registered account immediately
        setTimeout(async () => {
          try {
            const loginRes = await api.auth.login(email, password);
            if (loginRes.success && loginRes.data) {
              const { user, session } = loginRes.data;
              const mockUser = {
                id: user.id,
                email: user.email,
                first_name: firstName,
                last_name: lastName,
                role: 'patient',
              };
              const mockProfile = {
                target_weight: 70.0,
                daily_calories_target: 2000,
                daily_water_target: 3000,
                daily_steps_target: 10000,
                daily_sleep_target: 8.0,
              };

              dispatch(loginSuccess({
                token: session.access_token,
                user: mockUser,
                profile: mockProfile,
              }));
              navigate('/dashboard');
            } else {
              setIsRegistering(false);
              setLocalSuccess('Registered! Please sign in.');
            }
          } catch (loginErr) {
            setIsRegistering(false);
            setLocalSuccess('Profile created successfully! Please sign in.');
          }
        }, 1200);
      } else {
        dispatch(loginFailure(response.message || 'Registration failed'));
      }
    } catch (err) {
      console.error('❌ [REGISTER ERROR]:', err);
      const errMsg = err.response?.data?.message || err.response?.data?.details?.[0] || 'Registration failed. Check details.';
      dispatch(loginFailure(errMsg));
    }
  };

  const handleQuickDemo = () => {
    dispatch(loginStart());
    setTimeout(() => {
      const mockUser = {
        id: 'usr_pat_alex',
        email: 'alex.rivera@glpfyme.com',
        first_name: 'Alex',
        last_name: 'Rivera',
        role: 'patient',
      };
      const mockProfile = {
        target_weight: 68.0,
        daily_calories_target: 1850,
        daily_water_target: 3500,
        daily_steps_target: 10000,
        daily_sleep_target: 8.0,
      };

      dispatch(loginSuccess({
        token: 'mock_patient_session_token_jwt',
        user: mockUser,
        profile: mockProfile,
      }));

      navigate('/dashboard');
    }, 600);
  };

  return (
    <div style={styles.authContainer}>
      {/* branding panel */}
      <div style={styles.brandingSection}>
        <div onClick={() => navigate('/')} style={{...styles.logoBadge, cursor: 'pointer'}}>
          <Sparkles color="#fff" size={24} />
          <span style={styles.logoText}>GLPFYME</span>
        </div>
        <h1 style={styles.brandingTitle}>Advanced Metabolic Health Portal</h1>
        <p style={styles.brandingSubtitle}>
          Secure Web3 telehealth dashboard delivering multi-horizon weight projections, 
          AI visual nutrition logging, and secure clinical consulting streams.
        </p>
        <button onClick={() => navigate('/')} className="btn-secondary" style={styles.backHomeBtn}>
          <ArrowLeft size={16} />
          <span>Back to Landing Page</span>
        </button>
      </div>

      {/* card input workspace */}
      <div style={styles.cardSection}>
        <div className="glass-panel" style={styles.authCard}>
          <div style={styles.cardHeader}>
            <Shield color="var(--primary)" size={32} />
            <h2 style={styles.cardTitle}>
              {isRegistering ? 'Patient Account Creation' : 'Patient Registry Workspace'}
            </h2>
            <p style={styles.cardSubtitle}>
              {isRegistering 
                ? 'Create a secure profile to track biomarkers and schedule clinical consults' 
                : 'Sign in to enter your HIPAA secure clinical workspace'}
            </p>
          </div>

          <form onSubmit={isRegistering ? handleRegister : handleLogin} style={styles.authForm}>
            {error && <div style={styles.errorMessage}>{error}</div>}
            {localSuccess && <div style={styles.successMessage}>{localSuccess}</div>}

            {isRegistering && (
              <div style={styles.rowFields}>
                <div className="form-group">
                  <label className="form-label" htmlFor="firstName">First Name</label>
                  <div style={styles.inputWrapper}>
                    <User size={16} style={styles.inputIcon} />
                    <input
                      id="firstName"
                      type="text"
                      className="form-input"
                      placeholder="Alex"
                      style={styles.inputWithIcon}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="lastName">Last Name</label>
                  <div style={styles.inputWrapper}>
                    <User size={16} style={styles.inputIcon} />
                    <input
                      id="lastName"
                      type="text"
                      className="form-input"
                      placeholder="Rivera"
                      style={styles.inputWithIcon}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <div style={styles.inputWrapper}>
                <Mail size={16} style={styles.inputIcon} />
                <input
                  id="email"
                  type="email"
                  className="form-input"
                  placeholder="name@glpfyme.com"
                  style={styles.inputWithIcon}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {isRegistering && (
              <div className="form-group">
                <label className="form-label" htmlFor="phone">Phone Number (Optional)</label>
                <div style={styles.inputWrapper}>
                  <Phone size={16} style={styles.inputIcon} />
                  <input
                    id="phone"
                    type="tel"
                    className="form-input"
                    placeholder="+91 99999 99999"
                    style={styles.inputWithIcon}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div style={styles.inputWrapper}>
                <Lock size={16} style={styles.inputIcon} />
                <input
                  id="password"
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  style={styles.inputWithIcon}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" style={styles.submitBtn} disabled={loading}>
              <LogIn size={18} />
              {loading 
                ? 'Processing Clinical Authentication...' 
                : isRegistering ? 'Register and Claim Scan' : 'Sign In to Workspace'}
            </button>
          </form>

          {/* Toggle Action link */}
          <div style={styles.toggleRow}>
            <span>
              {isRegistering ? 'Already have a clinical account?' : 'New metabolic patient?'}
            </span>
            <button 
              onClick={() => {
                setIsRegistering(!isRegistering);
                dispatch(loginFailure('')); // Clear any outstanding errors
                setLocalSuccess('');
              }} 
              style={styles.toggleBtn}
            >
              {isRegistering ? 'Sign In Here' : 'Register Here'}
            </button>
          </div>

          <div style={styles.dividerRow}>
            <div style={styles.dividerLine} />
            <span style={styles.dividerText}>OR</span>
            <div style={styles.dividerLine} />
          </div>

          <button onClick={handleQuickDemo} className="btn-secondary" style={styles.demoBtn}>
            <Sparkles size={18} color="var(--primary)" />
            <span>Launch Clinical Demo Sandbox</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  authContainer: {
    display: 'flex',
    minHeight: '100vh',
    width: '100%',
    background: 'radial-gradient(circle at 10% 20%, rgba(27, 139, 59, 0.05) 0%, rgba(255, 255, 255, 1) 90%)',
  },
  brandingSection: {
    flex: 1.2,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    padding: '80px',
    backgroundColor: '#1b8b3b',
    color: '#ffffff',
    backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255, 255, 255, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
    position: 'relative',
    overflow: 'hidden',
  },
  logoBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '40px',
  },
  logoText: {
    fontFamily: "'Outfit', sans-serif",
    fontSize: '24px',
    fontWeight: '800',
    letterSpacing: '0.05em',
  },
  brandingTitle: {
    fontSize: '44px',
    fontWeight: '800',
    lineHeight: '1.2',
    marginBottom: '20px',
    color: '#ffffff',
  },
  brandingSubtitle: {
    fontSize: '16px',
    lineHeight: '1.6',
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '400',
    marginBottom: '40px',
  },
  backHomeBtn: {
    alignSelf: 'flex-start',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 20px',
    height: '42px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: '#ffffff',
    border: '1px solid rgba(255, 255, 255, 0.2)',
  },
  cardSection: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
  },
  authCard: {
    width: '100%',
    maxWidth: '460px',
    padding: '36px',
    borderRadius: '16px',
  },
  cardHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    marginBottom: '24px',
  },
  cardTitle: {
    fontSize: '20px',
    fontWeight: '900',
    marginTop: '12px',
    color: 'var(--text-main)',
  },
  cardSubtitle: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginTop: '6px',
    lineHeight: '1.4',
  },
  authForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  rowFields: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
  },
  inputWrapper: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-muted)',
  },
  inputWithIcon: {
    paddingLeft: '38px',
  },
  submitBtn: {
    width: '100%',
    height: '44px',
    fontSize: '13px',
    marginTop: '16px',
    borderRadius: '8px',
  },
  toggleRow: {
    display: 'flex',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '20px',
  },
  toggleBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary)',
    fontWeight: '800',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline',
  },
  dividerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    margin: '20px 0',
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    backgroundColor: 'var(--border)',
  },
  dividerText: {
    fontSize: '11px',
    fontWeight: '800',
    color: 'var(--text-muted)',
  },
  demoBtn: {
    width: '100%',
    height: '44px',
    fontSize: '13px',
    borderRadius: '8px',
  },
  errorMessage: {
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '10px',
    border: '1px solid #fecaca',
  },
  successMessage: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: '600',
    marginBottom: '10px',
    border: '1px solid #bbf7d0',
  },
};
