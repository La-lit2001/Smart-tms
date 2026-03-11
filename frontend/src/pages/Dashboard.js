import React, { useState, useEffect } from 'react';
import { reportsAPI, vehiclesAPI } from '../utils/api';
import { Car, Users, TrendingUp, Clock, ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format } from 'date-fns';

const COLORS = ['#52c4ff', '#00e5a0', '#ff9f43', '#a29bfe', '#ff5757'];

const StatCard = ({ title, value, icon, colorClass, change, changeLabel }) => (
  <div className={`stat-card ${colorClass}`}>
    <div className={`stat-icon ${colorClass}`}>{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{title}</div>
    {change !== undefined && (
      <div style={{ marginTop: '8px', fontSize: '12px', color: change >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
        {change >= 0 ? <ArrowUpRight size={12} style={{ display: 'inline' }} /> : <ArrowDownRight size={12} style={{ display: 'inline' }} />}
        {Math.abs(change)} {changeLabel}
      </div>
    )}
  </div>
);

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('today');

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.getSummary({ period });
      setData(res.data);
    } catch (err) {
      console.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const peakHoursData = data?.peak_hours?.map(h => ({
    hour: `${h.hour}:00`,
    entries: h.count
  })) || [];

  const typeData = data?.by_type?.map(t => ({
    name: t.vehicle_type,
    value: parseInt(t.count)
  })) || [];

  const purposeData = data?.by_purpose?.map(p => ({
    name: p.purpose,
    value: parseInt(p.count)
  })) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">
            {format(new Date(), 'EEEE, MMMM d, yyyy')} — Real-time overview
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['today', 'week', 'month'].map(p => (
            <button
              key={p}
              className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPeriod(p)}
              style={{ textTransform: 'capitalize' }}
            >
              {p === 'today' ? 'Today' : p === 'week' ? 'This Week' : 'This Month'}
            </button>
          ))}
        </div>
      </div>

      <div className="page-content">
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner" style={{ width: 40, height: 40 }} />
            <span>Loading dashboard...</span>
          </div>
        ) : (
          <>
            <div className="stats-grid">
              <StatCard title="Total Entries" value={data?.summary?.total_entries || 0} icon={<TrendingUp size={20} />} colorClass="blue" />
              <StatCard title="Currently Inside" value={data?.summary?.currently_inside || 0} icon={<Activity size={20} />} colorClass="green" />
              <StatCard title="Registered Vehicles" value={data?.summary?.total_registered || 0} icon={<Car size={20} />} colorClass="purple" />
              <StatCard title="Avg Stay (min)" value={data?.summary?.avg_duration_minutes || 0} icon={<Clock size={20} />} colorClass="orange" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              {/* Peak Hours */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Peak Entry Hours</div>
                  <Activity size={16} style={{ color: 'var(--text-muted)' }} />
                </div>
                {peakHoursData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={peakHoursData}>
                      <defs>
                        <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#52c4ff" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#52c4ff" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="hour" tick={{ fill: '#7b9bbf', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#7b9bbf', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: '#131d35', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '8px', color: '#e8f4fd' }} />
                      <Area type="monotone" dataKey="entries" stroke="#52c4ff" strokeWidth={2} fill="url(#colorEntries)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state" style={{ padding: '30px' }}>
                    <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>No data for this period</div>
                  </div>
                )}
              </div>

              {/* Vehicle Types */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">By Vehicle Type</div>
                  <Car size={16} style={{ color: 'var(--text-muted)' }} />
                </div>
                {typeData.length > 0 ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <ResponsiveContainer width={150} height={150}>
                      <PieChart>
                        <Pie data={typeData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value">
                          {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: '#131d35', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '8px', color: '#e8f4fd' }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ flex: 1 }}>
                      {typeData.map((item, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '13px' }}>
                          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                          <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{item.name}</span>
                          <span style={{ fontWeight: 600 }}>{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '30px' }}>
                    <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>No data for this period</div>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Recent Activity</div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Last 10 entries</span>
              </div>
              {data?.recent_activity?.length > 0 ? (
                <div className="table-wrapper" style={{ border: 'none' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Vehicle</th>
                        <th>Owner</th>
                        <th>Type</th>
                        <th>Purpose</th>
                        <th>Entry Time</th>
                        <th>Exit Time</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_activity.slice(0, 10).map((log) => (
                        <tr key={log.id}>
                          <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{log.vehicle_number}</td>
                          <td>{log.owner_name}</td>
                          <td><span className="badge badge-info">{log.vehicle_type}</span></td>
                          <td><span className="badge badge-purple">{log.purpose}</span></td>
                          <td style={{ fontSize: '12px' }}>
                            {log.entry_time ? format(new Date(log.entry_time), 'MMM d, HH:mm') : '—'}
                          </td>
                          <td style={{ fontSize: '12px' }}>
                            {log.exit_time ? format(new Date(log.exit_time), 'MMM d, HH:mm') : '—'}
                          </td>
                          <td>
                            <span className={`badge badge-${log.status === 'INSIDE' ? 'inside' : 'outside'}`}>
                              <span className={`status-dot ${log.status?.toLowerCase()}`} />
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">📋</div>
                  <div className="empty-state-title">No activity yet</div>
                  <div className="empty-state-desc">Vehicle movements will appear here</div>
                </div>
              )}
            </div>

            {/* Purpose breakdown */}
            {purposeData.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginTop: '16px' }}>
                {purposeData.map((item, i) => (
                  <div key={i} className="stat-card" style={{ padding: '16px', border: `1px solid ${COLORS[i]}30`, background: `${COLORS[i]}08` }}>
                    <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'Syne', color: COLORS[i] }}>{item.value}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{item.name}</div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
