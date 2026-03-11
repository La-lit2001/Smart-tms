import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, Car, QrCode, FileText, Users, LogOut,
  Shield, BarChart3, PlusCircle, X
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const adminNav = [
    { to: '/dashboard', icon: <LayoutDashboard />, label: 'Dashboard' },
    { to: '/vehicles', icon: <Car />, label: 'Vehicles' },
    { to: '/register-vehicle', icon: <PlusCircle />, label: 'Register Vehicle' },
    { to: '/reports', icon: <BarChart3 />, label: 'Reports' },
    { to: '/users', icon: <Users />, label: 'Manage Users' },
  ];

  const guardNav = [
    { to: '/scanner', icon: <QrCode />, label: 'QR Scanner' },
    { to: '/vehicles', icon: <Car />, label: 'Vehicle Records' },
  ];

  const navItems = isAdmin ? adminNav : guardNav;

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99, backdropFilter: 'blur(2px)' }} />}
      <nav className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">🚗</div>
          <div>
            <div className="logo-text">Smart<span>TMS</span></div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Transport Manager</div>
          </div>
          <button onClick={onClose} style={{ display: 'none', marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }} className="sidebar-close">
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-nav">
          <div className="nav-section-title">{isAdmin ? 'Admin Panel' : 'Guard Panel'}</div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <div className="nav-section-title" style={{ marginTop: '16px' }}>Guard Access</div>
              <NavLink to="/scanner" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={onClose}>
                <QrCode />
                <span>QR Scanner</span>
              </NavLink>
            </>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{getInitials(user?.full_name || user?.username)}</div>
            <div className="user-info">
              <div className="user-name">{user?.full_name || user?.username}</div>
              <div className="user-role">{user?.role}</div>
            </div>
            <button className="logout-btn" onClick={handleLogout} title="Logout">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Sidebar;
