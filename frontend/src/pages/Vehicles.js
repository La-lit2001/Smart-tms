import React, { useState, useEffect, useCallback } from 'react';
import { vehiclesAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { Search, Filter, Download, Eye, QrCode, Trash2, RefreshCw, X } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

const VEHICLE_TYPES = ['', 'Car', 'Bike', 'Truck', 'Van', 'Bus', 'Other'];
const PURPOSES = ['', 'Staff', 'Visitor', 'Delivery', 'Resident', 'Emergency'];

const VehicleDetailModal = ({ vehicle, onClose }) => {
  const [qrData, setQrData] = useState(null);

  useEffect(() => {
    vehiclesAPI.getById(vehicle.id).then(res => {
      vehiclesAPI.getQR(vehicle.id).then(qrRes => setQrData(qrRes.data.qr_code));
    });
  }, [vehicle.id]);

  const handleDownload = () => {
    if (!qrData) return;
    const link = document.createElement('a');
    link.href = qrData;
    link.download = `QR_${vehicle.vehicle_number}.png`;
    link.click();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Vehicle Details — {vehicle.vehicle_number}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>
            <div>
              {[
                ['Vehicle Number', vehicle.vehicle_number],
                ['Owner', vehicle.owner_name],
                ['Type', vehicle.vehicle_type],
                ['Purpose', vehicle.purpose],
                ['Status', vehicle.status],
                ['Phone', vehicle.phone_number || '—'],
                ['Email', vehicle.email || '—'],
                ['Registered', vehicle.created_at ? format(new Date(vehicle.created_at), 'MMM d, yyyy') : '—'],
                ['Last Entry', vehicle.entry_time ? format(new Date(vehicle.entry_time), 'MMM d, HH:mm') : '—'],
                ['Last Exit', vehicle.exit_time ? format(new Date(vehicle.exit_time), 'MMM d, HH:mm') : '—'],
              ].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                  <span style={{ fontWeight: 500 }}>{value}</span>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center' }}>
              {qrData ? (
                <>
                  <div className="qr-display">
                    <img src={qrData} alt="QR" />
                    <div className="qr-vehicle-number">{vehicle.vehicle_number}</div>
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={handleDownload} style={{ marginTop: '12px', width: '100%', justifyContent: 'center' }}>
                    <Download size={14} /> Download QR
                  </button>
                </>
              ) : (
                <div className="loading-overlay" style={{ minHeight: '150px' }}>
                  <div className="spinner" />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

const Vehicles = () => {
  const { isAdmin } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', type: '', purpose: '', status: '', date_from: '', date_to: '' });
  const [sort, setSort] = useState({ sort: 'created_at', order: 'DESC' });
  const [loading, setLoading] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const loadVehicles = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { ...filters, ...sort, page, limit: pagination.limit };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const res = await vehiclesAPI.getAll(params);
      setVehicles(res.data.vehicles);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  }, [filters, sort, pagination.limit]);

  useEffect(() => { loadVehicles(1); }, [filters, sort]);

  const handleDelete = async (id, vehicleNumber) => {
    if (!window.confirm(`Remove vehicle ${vehicleNumber}? This cannot be undone.`)) return;
    try {
      await vehiclesAPI.delete(id);
      toast.success('Vehicle removed');
      loadVehicles(pagination.page);
    } catch {
      toast.error('Failed to remove vehicle');
    }
  };

  const handleSort = (col) => {
    setSort(prev => ({ sort: col, order: prev.sort === col && prev.order === 'ASC' ? 'DESC' : 'ASC' }));
  };

  const clearFilters = () => {
    setFilters({ search: '', type: '', purpose: '', status: '', date_from: '', date_to: '' });
  };

  const hasActiveFilters = Object.values(filters).some(v => v);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Vehicle Records</div>
          <div className="page-subtitle">{pagination.total} vehicles total</div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => loadVehicles(pagination.page)}>
            <RefreshCw size={14} /> Refresh
          </button>
          {isAdmin && (
            <a href="/register-vehicle" className="btn btn-primary btn-sm">+ Register Vehicle</a>
          )}
        </div>
      </div>

      <div className="page-content">
        {/* Filters */}
        <div className="filter-bar">
          <div className="search-input-wrap" style={{ flex: 1, minWidth: '200px' }}>
            <Search size={16} />
            <input
              className="form-input"
              placeholder="Search by number or owner..."
              value={filters.search}
              onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
            />
          </div>

          <button className={`btn btn-sm ${showFilters ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setShowFilters(!showFilters)}>
            <Filter size={14} /> Filters {hasActiveFilters && <span className="badge badge-info" style={{ padding: '1px 6px', fontSize: '10px' }}>ON</span>}
          </button>

          {hasActiveFilters && (
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}><X size={14} /> Clear</button>
          )}
        </div>

        {showFilters && (
          <div className="card" style={{ marginBottom: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Vehicle Type</label>
                <select className="form-select" value={filters.type} onChange={e => setFilters(p => ({ ...p, type: e.target.value }))}>
                  {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t || 'All Types'}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Purpose</label>
                <select className="form-select" value={filters.purpose} onChange={e => setFilters(p => ({ ...p, purpose: e.target.value }))}>
                  {PURPOSES.map(p => <option key={p} value={p}>{p || 'All Purposes'}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Status</label>
                <select className="form-select" value={filters.status} onChange={e => setFilters(p => ({ ...p, status: e.target.value }))}>
                  <option value="">All Status</option>
                  <option value="INSIDE">Inside</option>
                  <option value="OUTSIDE">Outside</option>
                </select>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">From Date</label>
                <input type="date" className="form-input" value={filters.date_from}
                  onChange={e => setFilters(p => ({ ...p, date_from: e.target.value }))} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">To Date</label>
                <input type="date" className="form-input" value={filters.date_to}
                  onChange={e => setFilters(p => ({ ...p, date_to: e.target.value }))} />
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="card" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading-overlay"><div className="spinner" style={{ width: 36, height: 36 }} /><span>Loading vehicles...</span></div>
          ) : vehicles.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🚗</div>
              <div className="empty-state-title">No vehicles found</div>
              <div className="empty-state-desc">Try adjusting your filters or register new vehicles</div>
            </div>
          ) : (
            <>
              <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
                <table>
                  <thead>
                    <tr>
                      <th onClick={() => handleSort('vehicle_number')} style={{ cursor: 'pointer' }}>
                        Vehicle No {sort.sort === 'vehicle_number' ? (sort.order === 'ASC' ? '↑' : '↓') : ''}
                      </th>
                      <th onClick={() => handleSort('owner_name')} style={{ cursor: 'pointer' }}>Owner</th>
                      <th>Type</th>
                      <th>Purpose</th>
                      <th onClick={() => handleSort('entry_time')} style={{ cursor: 'pointer' }}>Entry Time</th>
                      <th>Exit Time</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vehicles.map(v => (
                      <tr key={v.id}>
                        <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{v.vehicle_number}</td>
                        <td>{v.owner_name}</td>
                        <td><span className="badge badge-info">{v.vehicle_type}</span></td>
                        <td><span className="badge badge-purple">{v.purpose}</span></td>
                        <td style={{ fontSize: '12px' }}>
                          {v.entry_time ? format(new Date(v.entry_time), 'MMM d, HH:mm') : '—'}
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          {v.exit_time ? format(new Date(v.exit_time), 'MMM d, HH:mm') : '—'}
                        </td>
                        <td>
                          <span className={`badge badge-${v.status === 'INSIDE' ? 'inside' : 'outside'}`}>
                            <span className={`status-dot ${v.status?.toLowerCase() || 'outside'}`} />
                            {v.status || 'OUTSIDE'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setSelectedVehicle(v)} title="View Details">
                              <Eye size={14} />
                            </button>
                            {isAdmin && (
                              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(v.id, v.vehicle_number)}
                                title="Remove" style={{ color: 'var(--accent-red)' }}>
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="pagination">
                <div className="pagination-info">
                  Showing {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                </div>
                <div className="pagination-btns">
                  <button className="pagination-btn" onClick={() => loadVehicles(pagination.page - 1)} disabled={pagination.page <= 1}>←</button>
                  {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <button key={page} className={`pagination-btn ${page === pagination.page ? 'active' : ''}`}
                        onClick={() => loadVehicles(page)}>{page}</button>
                    );
                  })}
                  <button className="pagination-btn" onClick={() => loadVehicles(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>→</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {selectedVehicle && <VehicleDetailModal vehicle={selectedVehicle} onClose={() => setSelectedVehicle(null)} />}
    </div>
  );
};

export default Vehicles;
