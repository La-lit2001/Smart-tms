import React, { useState, useEffect } from 'react';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { Plus, Edit, UserX, X, Shield, User } from 'lucide-react';
import { format } from 'date-fns';

const UserModal = ({ user, onClose, onSave }) => {
  const [form, setForm] = useState(user ? {
    full_name: user.full_name || '', email: user.email || '',
    role: user.role, password: '', is_active: user.is_active
  } : {
    username: '', password: '', role: 'guard', full_name: '', email: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user && (!form.username || !form.password)) {
      toast.error('Username and password required');
      return;
    }
    setLoading(true);
    try {
      if (user) {
        const updateData = { full_name: form.full_name, email: form.email, role: form.role, is_active: form.is_active };
        if (form.password) updateData.password = form.password;
        await authAPI.updateUser(user.id, updateData);
        toast.success('User updated');
      } else {
        await authAPI.createUser(form);
        toast.success('User created');
      }
      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{user ? 'Edit User' : 'Create New User'}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit}>
            {!user && (
              <div className="form-group">
                <label className="form-label">Username <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                <input className="form-input" value={form.username || ''}
                  onChange={e => setForm(p => ({ ...p, username: e.target.value }))} placeholder="Enter username" />
              </div>
            )}
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={form.full_name}
                  onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} placeholder="Full name" />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="Email address" />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                  <option value="guard">Guard</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{user ? 'New Password (optional)' : 'Password *'}</label>
                <input className="form-input" type="password" value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder={user ? 'Leave blank to keep current' : 'Set password'} />
              </div>
            </div>
            {user && (
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                  <input type="checkbox" checked={form.is_active}
                    onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} />
                  <span>Account Active</span>
                </label>
              </div>
            )}
            <div className="modal-footer" style={{ padding: '0', marginTop: '16px' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><div className="spinner" /> Saving...</> : user ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | user object

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await authAPI.getUsers();
      setUsers(res.data.users);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleDeactivate = async (id, username) => {
    if (!window.confirm(`Deactivate user "${username}"?`)) return;
    try {
      await authAPI.deleteUser(id);
      toast.success('User deactivated');
      loadUsers();
    } catch {
      toast.error('Failed to deactivate user');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">User Management</div>
          <div className="page-subtitle">Manage admin and guard accounts</div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModal('create')}>
          <Plus size={14} /> Add User
        </button>
      </div>

      <div className="page-content">
        <div className="card" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading-overlay"><div className="spinner" style={{ width: 36, height: 36 }} /></div>
          ) : (
            <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>User</th><th>Username</th><th>Role</th><th>Email</th><th>Status</th><th>Joined</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="user-avatar" style={{ width: '32px', height: '32px', fontSize: '12px' }}>
                            {(u.full_name || u.username).slice(0, 2).toUpperCase()}
                          </div>
                          <span>{u.full_name || '—'}</span>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>@{u.username}</td>
                      <td>
                        <span className={`badge ${u.role === 'admin' ? 'badge-danger' : 'badge-info'}`}>
                          {u.role === 'admin' ? <Shield size={10} /> : <User size={10} />}
                          {u.role}
                        </span>
                      </td>
                      <td style={{ fontSize: '13px' }}>{u.email || '—'}</td>
                      <td>
                        <span className={`badge ${u.is_active ? 'badge-inside' : 'badge-secondary'}`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ fontSize: '12px' }}>
                        {u.created_at ? format(new Date(u.created_at), 'MMM d, yyyy') : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setModal(u)} title="Edit">
                            <Edit size={14} />
                          </button>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDeactivate(u.id, u.username)}
                            title="Deactivate" style={{ color: 'var(--accent-red)' }}>
                            <UserX size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modal !== null && (
        <UserModal
          user={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={loadUsers}
        />
      )}
    </div>
  );
};

export default Users;
