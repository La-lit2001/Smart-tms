import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area, CartesianGrid } from 'recharts';
import { Download, Calendar, BarChart3, FileText } from 'lucide-react';
import { format } from 'date-fns';

const COLORS = ['#52c4ff', '#00e5a0', '#ff9f43', '#a29bfe', '#ff5757'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px' }}>
      <div style={{ fontWeight: 600, marginBottom: '4px' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>{p.name}: {p.value}</div>
      ))}
    </div>
  );
};

const Reports = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('week');
  const [dateRange, setDateRange] = useState({ date_from: '', date_to: '' });
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => { loadReport(); }, [period]);

  const loadReport = async () => {
    setLoading(true);
    try {
      const params = { period, ...dateRange };
      const res = await reportsAPI.getSummary(params);
      setData(res.data);
    } catch {
      toast.error('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const res = await reportsAPI.getLogs({ ...dateRange });
      setLogs(res.data.logs);
    } catch {
      toast.error('Failed to load logs');
    } finally {
      setLogsLoading(false);
    }
  };

  const exportCSV = () => {
    if (!logs.length) { toast('No logs to export'); return; }
    const headers = ['ID', 'Vehicle Number', 'Owner', 'Type', 'Purpose', 'Entry Time', 'Exit Time', 'Status', 'Duration (min)', 'Entry Guard', 'Exit Guard'];
    const rows = logs.map(l => [
      l.id, l.vehicle_number, l.owner_name, l.vehicle_type, l.purpose,
      l.entry_time ? format(new Date(l.entry_time), 'yyyy-MM-dd HH:mm') : '',
      l.exit_time ? format(new Date(l.exit_time), 'yyyy-MM-dd HH:mm') : '',
      l.status, l.duration_minutes || '', l.entry_guard || '', l.exit_guard || ''
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TMS_Report_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Report downloaded!');
  };

  const peakHoursData = data?.peak_hours?.map(h => ({
    hour: `${String(h.hour).padStart(2, '0')}:00`,
    vehicles: parseInt(h.count)
  })) || [];

  const dailyData = data?.daily_trend?.map(d => ({
    date: format(new Date(d.date), 'MMM d'),
    entries: parseInt(d.entries),
    exits: parseInt(d.exits)
  })) || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Reports & Analytics</div>
          <div className="page-subtitle">Vehicle movement statistics and insights</div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => { loadLogs(); }}>
            <FileText size={14} /> Load Logs
          </button>
          <button className="btn btn-primary btn-sm" onClick={exportCSV} disabled={!logs.length}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Period Selector */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
          {['today', 'week', 'month'].map(p => (
            <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPeriod(p)} style={{ textTransform: 'capitalize' }}>
              {p === 'today' ? 'Today' : p === 'week' ? 'This Week' : 'This Month'}
            </button>
          ))}
          <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto', alignItems: 'center' }}>
            <input type="date" className="form-input" style={{ width: 'auto', fontSize: '13px', padding: '6px 10px' }}
              value={dateRange.date_from} onChange={e => setDateRange(p => ({ ...p, date_from: e.target.value }))} />
            <span style={{ color: 'var(--text-muted)' }}>to</span>
            <input type="date" className="form-input" style={{ width: 'auto', fontSize: '13px', padding: '6px 10px' }}
              value={dateRange.date_to} onChange={e => setDateRange(p => ({ ...p, date_to: e.target.value }))} />
            <button className="btn btn-secondary btn-sm" onClick={loadReport}><Calendar size={14} /> Apply</button>
          </div>
        </div>

        {loading ? (
          <div className="loading-overlay"><div className="spinner" style={{ width: 40, height: 40 }} /><span>Generating report...</span></div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="stats-grid" style={{ marginBottom: '20px' }}>
              <div className="stat-card blue">
                <div className="stat-icon blue"><BarChart3 size={20} /></div>
                <div className="stat-value">{data?.summary?.total_entries || 0}</div>
                <div className="stat-label">Total Entries</div>
              </div>
              <div className="stat-card green">
                <div className="stat-icon green">🏠</div>
                <div className="stat-value">{data?.summary?.currently_inside || 0}</div>
                <div className="stat-label">Currently Inside</div>
              </div>
              <div className="stat-card purple">
                <div className="stat-icon purple">🚗</div>
                <div className="stat-value">{data?.summary?.total_registered || 0}</div>
                <div className="stat-label">Registered Vehicles</div>
              </div>
              <div className="stat-card orange">
                <div className="stat-icon orange">⏱</div>
                <div className="stat-value">{data?.summary?.avg_duration_minutes || 0}</div>
                <div className="stat-label">Avg Stay (min)</div>
              </div>
            </div>

            {/* Charts Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', marginBottom: '16px' }}>
              {/* Daily Trend */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Daily Traffic Trend</div>
                </div>
                {dailyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={dailyData}>
                      <defs>
                        <linearGradient id="colEnt" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#52c4ff" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#52c4ff" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colExit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="date" tick={{ fill: '#7b9bbf', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#7b9bbf', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Area type="monotone" dataKey="entries" name="Entries" stroke="#52c4ff" fill="url(#colEnt)" strokeWidth={2} />
                      <Area type="monotone" dataKey="exits" name="Exits" stroke="#00e5a0" fill="url(#colExit)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state" style={{ padding: '40px' }}>No data for this period</div>
                )}
              </div>

              {/* By Purpose */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">By Purpose</div>
                </div>
                {data?.by_purpose?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={data.by_purpose} dataKey="count" nameKey="purpose" cx="50%" cy="50%"
                        outerRadius={70} innerRadius={35}>
                        {data.by_purpose.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                      <Legend formatter={(v) => <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state" style={{ padding: '40px' }}>No data</div>
                )}
              </div>
            </div>

            {/* Peak Hours */}
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-header">
                <div className="card-title">Peak Entry Hours</div>
              </div>
              {peakHoursData.length > 0 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={peakHoursData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fill: '#7b9bbf', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#7b9bbf', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="vehicles" name="Vehicles" fill="#52c4ff" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state" style={{ padding: '30px' }}>No data</div>
              )}
            </div>

            {/* Logs Table */}
            {logs.length > 0 && (
              <div className="card" style={{ padding: 0 }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="card-title">Detailed Logs ({logs.length})</div>
                  <button className="btn btn-primary btn-sm" onClick={exportCSV}><Download size={14} /> Export CSV</button>
                </div>
                <div className="table-wrapper" style={{ border: 'none', borderRadius: 0, maxHeight: '400px', overflow: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Vehicle</th><th>Owner</th><th>Type</th><th>Purpose</th>
                        <th>Entry</th><th>Exit</th><th>Duration</th><th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map(l => (
                        <tr key={l.id}>
                          <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{l.vehicle_number}</td>
                          <td>{l.owner_name}</td>
                          <td><span className="badge badge-info">{l.vehicle_type}</span></td>
                          <td><span className="badge badge-purple">{l.purpose}</span></td>
                          <td style={{ fontSize: '12px' }}>{l.entry_time ? format(new Date(l.entry_time), 'MMM d, HH:mm') : '—'}</td>
                          <td style={{ fontSize: '12px' }}>{l.exit_time ? format(new Date(l.exit_time), 'MMM d, HH:mm') : '—'}</td>
                          <td style={{ fontSize: '12px' }}>{l.duration_minutes ? `${l.duration_minutes}m` : '—'}</td>
                          <td><span className={`badge badge-${l.status === 'INSIDE' ? 'inside' : 'outside'}`}>{l.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Reports;
