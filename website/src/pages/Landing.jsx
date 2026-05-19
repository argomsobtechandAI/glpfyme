import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  Sparkles, 
  ShieldCheck, 
  Activity, 
  TrendingDown, 
  Video, 
  FileSpreadsheet, 
  ChevronRight, 
  Heart,
  Smartphone,
  Eye,
  Download,
  AppWindow
} from 'lucide-react';

export const Landing = () => {
  const navigate = useNavigate();
  const { token } = useSelector((state) => state.auth);

  // Hero Section Slide deck (Smartphone App Mockup Screens)
  const slides = [
    {
      src: "/images/mobile_app_screenshot_dashboard.png",
      alt: "Mobile App Vitals Dashboard View",
      label: "GLPFYME Mobile Vitals Tracker"
    },
    {
      src: "/images/mobile_app_screenshot_food_scanner.png",
      alt: "Mobile App Visual AI Plate Scanner View",
      label: "Nourish AI Visual Calorie Logger"
    },
    {
      src: "/images/mobile_app_screenshot_consultation.png",
      alt: "Mobile App WebRTC Video Consultation Room View",
      label: "Secure HIPAA Teleconsultation Session"
    }
  ];

  const [activeSlide, setActiveSlide] = useState(0);

  // Auto-play slider loop
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handleCTA = () => {
    if (token) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="landing-container">
      {/* Navigation Header */}
      <header className="landing-header">
        <div className="landing-logo-row">
          <Sparkles color="var(--primary)" size={20} />
          <span className="landing-logo-text">GLPFYME</span>
        </div>
        <nav className="landing-nav-links">
          <a href="#benefits" className="landing-nav-link">Benefits</a>
          <a href="#features" className="landing-nav-link">App Walkthrough</a>
          <a href="#testimonials" className="landing-nav-link">Success Stories</a>
        </nav>
        <button onClick={handleCTA} className="btn-primary" style={{ height: '36px', fontSize: '12px' }}>
          <span>{token ? 'Portal Dashboard' : 'Patient Login'}</span>
          <ChevronRight size={14} />
        </button>
      </header>

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-hero-content">
          <div className="landing-badge">
            <Smartphone size={12} color="var(--primary)" style={{ flexShrink: 0 }} />
            <span>GLPFYME Mobile App Showcase</span>
          </div>
          <h1 className="landing-hero-title">
            Optimize Your <span style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #15803d 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Metabolic Baseline</span> on the Go
          </h1>
          <p className="landing-hero-subtitle">
            Take absolute control of your dietary logging, daily vitals, and wellness trends. 
            Download the official **GLPFYME Mobile App** to track your meals visually using visual AI scanners, 
            and sync metrics directly to certified human dietitians for expert care.
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', width: '100%', marginBottom: '16px' }} className="landing-cta-row">
            <button onClick={handleCTA} className="btn-primary" style={{ height: '42px', padding: '0 20px', fontSize: '13px' }}>
              <span>Enter Web Portal Companion</span>
              <ChevronRight size={16} />
            </button>
            <a href="#download-section" className="btn-secondary" style={{ height: '42px', padding: '0 20px', fontSize: '13px', textDecoration: 'none' }}>
              <Download size={16} />
              <span>Download the Mobile App</span>
            </a>
          </div>
        </div>

        {/* Hero Interactive Smartphone Slider */}
        <div className="landing-hero-graphic">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
            <div className="landing-hero-slider">
              {slides.map((slide, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    width: '100%', 
                    height: '100%', 
                    opacity: activeSlide === idx ? 1 : 0, 
                    transition: 'opacity 0.5s ease-in-out',
                    zIndex: activeSlide === idx ? 2 : 1 
                  }}
                >
                  <img 
                    src={slide.src} 
                    alt={slide.alt} 
                    className="landing-hero-slide-img" 
                  />
                  <div 
                    style={{
                      position: 'absolute',
                      bottom: '16px',
                      left: '16px',
                      backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      backdropFilter: 'blur(6px)',
                      borderRadius: '100px',
                      padding: '6px 14px',
                      fontSize: '10px',
                      fontWeight: '800',
                      color: 'var(--text-main)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      zIndex: 10
                    }}
                  >
                    <Sparkles size={10} color="var(--primary)" />
                    <span>{slide.label}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Slider Dots indicators */}
            <div className="landing-slider-dots">
              {slides.map((_, idx) => (
                <div 
                  key={idx} 
                  className={`landing-slider-dot ${activeSlide === idx ? 'active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Regulatory & Compliance Banner */}
      <section className="landing-compliance-banner">
        <div className="landing-compliance-content">
          <ShieldCheck size={18} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
          <p className="landing-compliance-text">
            <strong>Regulatory & Clinical Standards:</strong> GLPFYME is exclusively a personal lifestyle logging and self-monitoring application. GLPFYME does not offer clinical diagnostics, biochemical forecasting, health cures, or AI-generated medical advice. Any therapeutic decisions or medical advice are provided solely by your certified human specialists during teleconsultations.
          </p>
        </div>
      </section>

      {/* App Promotion Banner */}
      <section id="download-section" className="landing-section" style={{ padding: '40px 24px' }}>
        <div className="landing-app-promo-card">
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px', color: '#ffffff' }}>
              Download the GLPFYME Mobile App
            </h3>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.5', maxWidth: '580px' }}>
              Access full biological tracking support in the palm of your hand. Log steps, track metabolic vital indices, capture meal photos, and consult with experts on both iOS and Android.
            </p>
            <div className="landing-app-badges">
              <a href="#download" className="landing-app-badge-btn">
                <AppWindow size={16} />
                <div style={{ textAlign: 'left', lineHeight: '1.1' }}>
                  <div style={{ fontSize: '8px', opacity: 0.6 }}>Download on the</div>
                  <div style={{ fontSize: '11px', fontWeight: '800' }}>App Store</div>
                </div>
              </a>
              <a href="#download" className="landing-app-badge-btn">
                <Smartphone size={16} />
                <div style={{ textAlign: 'left', lineHeight: '1.1' }}>
                  <div style={{ fontSize: '8px', opacity: 0.6 }}>GET IT ON</div>
                  <div style={{ fontSize: '11px', fontWeight: '800' }}>Google Play</div>
                </div>
              </a>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <Smartphone size={48} color="#ffffff" />
          </div>
        </div>
      </section>

      {/* Core Benefits */}
      <section id="benefits" className="landing-section" style={{ paddingTop: '20px' }}>
        <div className="landing-section-header">
          <h2 className="landing-section-title">Ecosystem Wellness Benefits</h2>
          <p className="landing-section-subtitle">
            Seamlessly monitor targets on both mobile and web layouts.
          </p>
        </div>

        <div className="landing-benefits-grid">
          <div className="glass-panel landing-benefit-card">
            <div className="landing-icon-circle" style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: 'rgba(27,139,59,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Heart size={18} color="var(--primary)" />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: '800' }}>Vitals Logs & Activity</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Log weight targets, daily hydration limits, and active physical steps records to keep structured records.
            </p>
          </div>

          <div className="glass-panel landing-benefit-card">
            <div className="landing-icon-circle" style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: 'rgba(27,139,59,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingDown size={18} color="var(--primary)" />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: '800' }}>Meal Target Milestones</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Set daily dietary goals inside your secure self-monitoring profiles and track nutritional balances consistently.
            </p>
          </div>

          <div className="glass-panel landing-benefit-card">
            <div className="landing-icon-circle" style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: 'rgba(27,139,59,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Video size={18} color="var(--primary)" />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: '800' }}>Direct Dietitian Video</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Consult securely over high-definition WebRTC telehealth streams with certified human dietary experts.
            </p>
          </div>
        </div>
      </section>

      {/* Visual walkthrough with mobile screenshots */}
      <section id="features" className="landing-section" style={{ backgroundColor: '#f8fafc' }}>
        <div className="landing-section-header">
          <h2 className="landing-section-title">Ecosystem Showcase</h2>
          <p className="landing-section-subtitle">
            Walk through how GLPFYME aids your daily biological log-keeping.
          </p>
        </div>

        <div className="landing-features-layout">
          {/* Showcase 1: Food Scanning */}
          <div className="landing-feature-row">
            <div className="landing-feature-text-col">
              <span style={{ fontSize: '28px', fontWeight: '900', color: 'rgba(27,139,59,0.15)', marginBottom: '8px' }}>01</span>
              <h3 className="landing-section-title" style={{ fontSize: '22px' }}>AI Photo Calorie Scanning</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '16px' }}>
                Capture daily meals with your phone camera. Our machine-learning image analyzers categorize nutritional structures instantly, logging protein, fat, and carbohydrate ratios inside your food diary.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700' }}>
                  <span style={{ color: 'var(--primary)' }}>✓</span> <span>Visual Plate Estimator</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700' }}>
                  <span style={{ color: 'var(--primary)' }}>✓</span> <span>Integrated Macronutrient Indexes</span>
                </div>
              </div>
            </div>
            <div className="landing-feature-image-col">
              <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden', border: '3px solid #ffffff', boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }}>
                <img 
                  src="/images/mobile_app_screenshot_food_scanner.png" 
                  alt="Mobile App AI Visual Calorie scanner mockup" 
                  style={{ width: '100%', maxWidth: '360px', display: 'block' }} 
                />
              </div>
            </div>
          </div>

          {/* Showcase 2: Telehealth */}
          <div className="landing-feature-row" style={{ flexDirection: 'row-reverse' }}>
            <div className="landing-feature-text-col">
              <span style={{ fontSize: '28px', fontWeight: '900', color: 'rgba(27,139,59,0.15)', marginBottom: '8px' }}>02</span>
              <h3 className="landing-section-title" style={{ fontSize: '22px' }}>Human Expert Encrypted Consults</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '16px' }}>
                Schedule personal, secure telehealth consultation sessions. Skip external conferencing links—our fully-integrated WebRTC platform runs directly within your workspace for continuous care.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700' }}>
                  <span style={{ color: 'var(--primary)' }}>✓</span> <span>Secure HIPAA Teleconference rooms</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700' }}>
                  <span style={{ color: 'var(--primary)' }}>✓</span> <span>Interactive Dietitian Calendar mapping</span>
                </div>
              </div>
            </div>
            <div className="landing-feature-image-col">
              <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden', border: '3px solid #ffffff', boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }}>
                <img 
                  src="/images/mobile_app_screenshot_consultation.png" 
                  alt="Mobile App WebRTC Video Consultation mockup" 
                  style={{ width: '100%', maxWidth: '360px', display: 'block' }} 
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="landing-section">
        <div className="landing-section-header">
          <h2 className="landing-section-title">Patient Testimonials</h2>
          <p className="landing-section-subtitle">
            Feedback from patients self-monitoring their wellness.
          </p>
        </div>

        <div className="landing-testimonials-grid">
          <div className="glass-panel landing-testimonial-card">
            <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
              {[...Array(5)].map((_, i) => <span key={i} style={{color: '#f59e0b', fontSize: '16px'}}>★</span>)}
            </div>
            <p style={{ fontSize: '12px', lineHeight: '1.6', fontStyle: 'italic', color: 'var(--text-main)', marginBottom: '16px' }}>
              "Sharing my daily logs and steps counts directly with my clinical dietitian was incredibly smooth. The portal keeps all my records secure and neat."
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '100px', backgroundColor: 'var(--primary)', color: '#ffffff', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                CM
              </div>
              <div>
                <h5 style={{ fontSize: '12px', fontWeight: '800' }}>Chandan Mallik</h5>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Self-Tracker since 2025</span>
              </div>
            </div>
          </div>

          <div className="glass-panel landing-testimonial-card">
            <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
              {[...Array(5)].map((_, i) => <span key={i} style={{color: '#f59e0b', fontSize: '16px'}}>★</span>)}
            </div>
            <p style={{ fontSize: '12px', lineHeight: '1.6', fontStyle: 'italic', color: 'var(--text-main)', marginBottom: '16px' }}>
              "The AI visual scanning saves me so much typing time. I can log my meals in seconds and keep clear chronological diaries of my macro goals."
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '100px', backgroundColor: 'var(--primary)', color: '#ffffff', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                RG
              </div>
              <div>
                <h5 style={{ fontSize: '12px', fontWeight: '800' }}>R. Gupta</h5>
                <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Self-Tracker since 2026</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <footer className="landing-footer">
        <p>© 2026 GLPFYME Systems Private Limited. All Rights Reserved.</p>
        <p style={{ maxWidth: '720px', margin: '10px auto 0', lineHeight: '1.5', opacity: 0.8 }}>
          Disclaimer: GLPFYME is a lifestyle self-monitoring support ecosystem. GLPFYME does not offer clinical diagnostics, biochemical forecasting, medical remedies, disease cures, or AI-generated medical advice. Any therapeutic decisions or medical advice are provided solely by your certified human specialists during teleconsultations.
        </p>
      </footer>
    </div>
  );
};
