const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /reports - Summary stats
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { period = 'today', date_from, date_to } = req.query;

    let startDate, endDate;
    const now = new Date();

    if (date_from && date_to) {
      startDate = date_from;
      endDate = date_to;
    } else {
      switch (period) {
        case 'today':
          startDate = endDate = now.toISOString().split('T')[0];
          break;
        case 'week':
          const weekAgo = new Date(now);
          weekAgo.setDate(weekAgo.getDate() - 7);
          startDate = weekAgo.toISOString().split('T')[0];
          endDate = now.toISOString().split('T')[0];
          break;
        case 'month':
          const monthAgo = new Date(now);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          startDate = monthAgo.toISOString().split('T')[0];
          endDate = now.toISOString().split('T')[0];
          break;
        default:
          startDate = endDate = now.toISOString().split('T')[0];
      }
    }

    // Total entries in period
    const [totalEntries] = await pool.execute(
      'SELECT COUNT(*) as count FROM vehicle_logs WHERE DATE(entry_time) BETWEEN ? AND ?',
      [startDate, endDate]
    );

    // Currently inside
    const [currentlyInside] = await pool.execute(
      `SELECT COUNT(*) as count FROM vehicle_logs vl
       INNER JOIN (SELECT vehicle_id, MAX(id) as max_id FROM vehicle_logs GROUP BY vehicle_id) latest
       ON vl.vehicle_id = latest.vehicle_id AND vl.id = latest.max_id
       WHERE vl.status = 'INSIDE'`
    );

    // Total vehicles registered
    const [totalVehicles] = await pool.execute(
      'SELECT COUNT(*) as count FROM vehicles WHERE is_active = TRUE'
    );

    // Entries by vehicle type
    const [byType] = await pool.execute(
      `SELECT v.vehicle_type, COUNT(vl.id) as count
       FROM vehicle_logs vl
       JOIN vehicles v ON vl.vehicle_id = v.id
       WHERE DATE(vl.entry_time) BETWEEN ? AND ?
       GROUP BY v.vehicle_type`,
      [startDate, endDate]
    );

    // Entries by purpose
    const [byPurpose] = await pool.execute(
      `SELECT v.purpose, COUNT(vl.id) as count
       FROM vehicle_logs vl
       JOIN vehicles v ON vl.vehicle_id = v.id
       WHERE DATE(vl.entry_time) BETWEEN ? AND ?
       GROUP BY v.purpose`,
      [startDate, endDate]
    );

    // Peak hours
    const [peakHours] = await pool.execute(
      `SELECT HOUR(entry_time) as hour, COUNT(*) as count
       FROM vehicle_logs
       WHERE DATE(entry_time) BETWEEN ? AND ? AND entry_time IS NOT NULL
       GROUP BY HOUR(entry_time)
       ORDER BY hour`,
      [startDate, endDate]
    );

    // Daily trend
    const [dailyTrend] = await pool.execute(
      `SELECT DATE(entry_time) as date, COUNT(*) as entries,
              SUM(CASE WHEN exit_time IS NOT NULL THEN 1 ELSE 0 END) as exits
       FROM vehicle_logs
       WHERE DATE(entry_time) BETWEEN ? AND ? AND entry_time IS NOT NULL
       GROUP BY DATE(entry_time)
       ORDER BY date`,
      [startDate, endDate]
    );

    // Recent activity
    const [recentActivity] = await pool.execute(
      `SELECT vl.*, v.vehicle_number, v.owner_name, v.vehicle_type, v.purpose,
              ug.full_name as entry_guard, ux.full_name as exit_guard
       FROM vehicle_logs vl
       JOIN vehicles v ON vl.vehicle_id = v.id
       LEFT JOIN users ug ON vl.entry_guard_id = ug.id
       LEFT JOIN users ux ON vl.exit_guard_id = ux.id
       WHERE DATE(vl.entry_time) BETWEEN ? AND ?
       ORDER BY vl.entry_time DESC
       LIMIT 50`,
      [startDate, endDate]
    );

    // Avg duration
    const [avgDuration] = await pool.execute(
      `SELECT AVG(TIMESTAMPDIFF(MINUTE, entry_time, exit_time)) as avg_minutes
       FROM vehicle_logs
       WHERE DATE(entry_time) BETWEEN ? AND ? AND entry_time IS NOT NULL AND exit_time IS NOT NULL`,
      [startDate, endDate]
    );

    res.json({
      success: true,
      period: { type: period, start: startDate, end: endDate },
      summary: {
        total_entries: totalEntries[0].count,
        currently_inside: currentlyInside[0].count,
        total_registered: totalVehicles[0].count,
        avg_duration_minutes: Math.round(avgDuration[0].avg_minutes || 0)
      },
      by_type: byType,
      by_purpose: byPurpose,
      peak_hours: peakHours,
      daily_trend: dailyTrend,
      recent_activity: recentActivity
    });
  } catch (error) {
    console.error('Reports error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /reports/logs - Detailed log export
router.get('/logs', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { date_from, date_to, vehicle_type, purpose, status } = req.query;

    let query = `
      SELECT vl.id, v.vehicle_number, v.owner_name, v.vehicle_type, v.purpose,
             vl.entry_time, vl.exit_time, vl.status,
             ug.full_name as entry_guard, ux.full_name as exit_guard,
             TIMESTAMPDIFF(MINUTE, vl.entry_time, vl.exit_time) as duration_minutes
      FROM vehicle_logs vl
      JOIN vehicles v ON vl.vehicle_id = v.id
      LEFT JOIN users ug ON vl.entry_guard_id = ug.id
      LEFT JOIN users ux ON vl.exit_guard_id = ux.id
      WHERE 1=1
    `;
    const params = [];

    if (date_from) { query += ' AND DATE(vl.entry_time) >= ?'; params.push(date_from); }
    if (date_to) { query += ' AND DATE(vl.entry_time) <= ?'; params.push(date_to); }
    if (vehicle_type) { query += ' AND v.vehicle_type = ?'; params.push(vehicle_type); }
    if (purpose) { query += ' AND v.purpose = ?'; params.push(purpose); }
    if (status) { query += ' AND vl.status = ?'; params.push(status); }

    query += ' ORDER BY vl.entry_time DESC LIMIT 500';

    const [logs] = await pool.execute(query, params);
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
