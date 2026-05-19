import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { PortalLayout } from './components/PortalLayout';
import { Dashboard } from './pages/Dashboard';
import { FoodDiary } from './pages/FoodDiary';
import { Consultations } from './pages/Consultations';
import { VitalsTracker } from './pages/VitalsTracker';
import { LabReports } from './pages/LabReports';
import { Profile } from './pages/Profile';

// Guard for checking active auth sessions
const PrivateRoute = ({ children }) => {
  const { token } = useSelector((state) => state.auth);
  return token ? <PortalLayout>{children}</PortalLayout> : <Navigate to="/login" replace />;
};

function App() {
  const { token } = useSelector((state) => state.auth);

  return (
    <Routes>
      {/* Public Guest Routes */}
      <Route 
        path="/" 
        element={<Landing />} 
      />
      <Route 
        path="/login" 
        element={!token ? <Login /> : <Navigate to="/dashboard" replace />} 
      />

      {/* HIPAA Protected Patient Routes */}
      <Route 
        path="/dashboard" 
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        } 
      />
      
      <Route 
        path="/food-diary" 
        element={
          <PrivateRoute>
            <FoodDiary />
          </PrivateRoute>
        } 
      />

      <Route 
        path="/consultations" 
        element={
          <PrivateRoute>
            <Consultations />
          </PrivateRoute>
        } 
      />

      <Route 
        path="/vitals-tracker" 
        element={
          <PrivateRoute>
            <VitalsTracker />
          </PrivateRoute>
        } 
      />

      <Route 
        path="/lab-reports" 
        element={
          <PrivateRoute>
            <LabReports />
          </PrivateRoute>
        } 
      />

      <Route 
        path="/profile" 
        element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        } 
      />

      {/* General Fallback Directives */}
      <Route 
        path="*" 
        element={<Navigate to={token ? "/dashboard" : "/"} replace />} 
      />
    </Routes>
  );
}

export default App;
