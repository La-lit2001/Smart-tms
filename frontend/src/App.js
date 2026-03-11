import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Scanner from './pages/Scanner';
import RegisterVehicle from './pages/RegisterVehicle';
import Vehicles from './pages/Vehicles';
import Reports from './pages/Reports';
import Users from './pages/Users';
import './index.css';

const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="app-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <button className="sidebar-toggle" onClick={() => setSidebarOpen(true)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
        </svg>
      </button>
      <main className="main-content">{children}</main>
    </div>
  );
};

const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="loading-overlay" style={{ minHeight: '100vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
      <span style={{ color: 'var(--text-secondary)' }}>Loading SmartTMS...</span>
    </div>
  );

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'guard' ? '/scanner' : '/dashboard'} /> : <Login />} />

      <Route path="/dashboard" element={
        <ProtectedRoute adminOnly><AppLayout><Dashboard /></AppLayout></ProtectedRoute>
      } />
      <Route path="/scanner" element={
        <ProtectedRoute><AppLayout><Scanner /></AppLayout></ProtectedRoute>
      } />
      <Route path="/register-vehicle" element={
        <ProtectedRoute adminOnly><AppLayout><RegisterVehicle /></AppLayout></ProtectedRoute>
      } />
      <Route path="/vehicles" element={
        <ProtectedRoute><AppLayout><Vehicles /></AppLayout></ProtectedRoute>
      } />
      <Route path="/reports" element={
        <ProtectedRoute adminOnly><AppLayout><Reports /></AppLayout></ProtectedRoute>
      } />
      <Route path="/users" element={
        <ProtectedRoute adminOnly><AppLayout><Users /></AppLayout></ProtectedRoute>
      } />

      <Route path="/" element={
        user ? <Navigate to={user.role === 'guard' ? '/scanner' : '/dashboard'} /> : <Navigate to="/login" />
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              fontSize: '14px',
              fontFamily: 'DM Sans, sans-serif',
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
            },
            success: { iconTheme: { primary: '#00e5a0', secondary: '#0a0f1e' } },
            error: { iconTheme: { primary: '#ff5757', secondary: '#0a0f1e' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
