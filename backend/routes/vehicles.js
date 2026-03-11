const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { pool } = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Generate QR code
const generateQRCode = async (vehicleData) => {
  const qrData = JSON.stringify({
    id: vehicleData.id,
    vehicle_number: vehicleData.vehicle_number,
    owner: vehicleData.owner_name,
    type: vehicleData.vehicle_type
  });
  return await QRCode.toDataURL(qrData, {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    quality: 0.92,
    margin: 1,
    width: 300,
    color: { dark: '#1a1a2e', light: '#FFFFFF' }
  });
};

// POST /vehicles/register
router.post('/register', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { vehicle_number, owner_name, vehicle_type, purpose, phone_number, email, notes } = req.body;
    if (!vehicle_number || !owner_name || !vehicle_type || !purpose) {
      return res.status(400).json({ success: false, message: 'Required fields missing' });
    }

    const [existing] = await pool.execute('SELECT id FROM vehicles WHERE vehicle_number = ?', [vehicle_number.toUpperCase()]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Vehicle number already registered' });
    }

    const [result] = await pool.execute(
      'INSERT INTO vehicles (vehicle_number, owner_name, vehicle_type, purpose, phone_number, email, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [vehicle_number.toUpperCase(), owner_name, vehicle_type, purpose, phone_number || '', email || '', notes || '']
    );

    const vehicleId = result.insertId;
    const [vehicleRows] = await pool.execute('SELECT * FROM vehicles WHERE id = ?', [vehicleId]);
    const vehicle = vehicleRows[0];

    const qrCode = await generateQRCode(vehicle);
    await pool.execute('UPDATE vehicles SET qr_code = ? WHERE id = ?', [qrCode, vehicleId]);

    // Create initial log entry
    await pool.execute(
      'INSERT INTO vehicle_logs (vehicle_id, status) VALUES (?, ?)',
      [vehicleId, 'OUTSIDE']
    );

    res.status(201).json({
      success: true,
      message: 'Vehicle registered successfully',
      vehicle: { ...vehicle, qr_code: qrCode }
    });
  } catch (error) {
    console.error('Register vehicle error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /vehicles
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { search, type, purpose, status, page = 1, limit = 20, date_from, date_to, sort = 'created_at', order = 'DESC' } = req.query;

    let query = `
      SELECT v.*, 
        vl.status, vl.entry_time, vl.exit_time, vl.id as log_id,
        ug.full_name as entry_guard_name, ux.full_name as exit_guard_name
      FROM vehicles v
      LEFT JOIN (
        SELECT vl1.* FROM vehicle_logs vl1
        INNER JOIN (SELECT vehicle_id, MAX(id) as max_id FROM vehicle_logs GROUP BY vehicle_id) vl2
        ON vl1.vehicle_id = vl2.vehicle_id AND vl1.id = vl2.max_id
      ) vl ON v.id = vl.vehicle_id
      LEFT JOIN users ug ON vl.entry_guard_id = ug.id
      LEFT JOIN users ux ON vl.exit_guard_id = ux.id
      WHERE v.is_active = TRUE
    `;
    const params = [];

    if (search) {
      query += ' AND (v.vehicle_number LIKE ? OR v.owner_name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (type) { query += ' AND v.vehicle_type = ?'; params.push(type); }
    if (purpose) { query += ' AND v.purpose = ?'; params.push(purpose); }
    if (status) { query += ' AND vl.status = ?'; params.push(status); }
    if (date_from) { query += ' AND DATE(vl.entry_time) >= ?'; params.push(date_from); }
    if (date_to) { query += ' AND DATE(vl.entry_time) <= ?'; params.push(date_to); }

    const allowedSorts = ['created_at', 'vehicle_number', 'owner_name', 'entry_time', 'exit_time'];
    const sortCol = allowedSorts.includes(sort) ? sort : 'created_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    query += ` ORDER BY v.${sortCol} ${sortOrder}`;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    query += ` LIMIT ${parseInt(limit)} OFFSET ${offset}`;

    const [vehicles] = await pool.execute(query, params);

    // Count query
    let countQuery = 'SELECT COUNT(*) as total FROM vehicles v LEFT JOIN (SELECT vl1.* FROM vehicle_logs vl1 INNER JOIN (SELECT vehicle_id, MAX(id) as max_id FROM vehicle_logs GROUP BY vehicle_id) vl2 ON vl1.vehicle_id = vl2.vehicle_id AND vl1.id = vl2.max_id) vl ON v.id = vl.vehicle_id WHERE v.is_active = TRUE';
    const countParams = [];
    if (search) { countQuery += ' AND (v.vehicle_number LIKE ? OR v.owner_name LIKE ?)'; countParams.push(`%${search}%`, `%${search}%`); }
    if (type) { countQuery += ' AND v.vehicle_type = ?'; countParams.push(type); }
    if (purpose) { countQuery += ' AND v.purpose = ?'; countParams.push(purpose); }
    if (status) { countQuery += ' AND vl.status = ?'; countParams.push(status); }

    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      vehicles: vehicles.map(v => ({ ...v, qr_code: undefined })),
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /vehicles/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [vehicles] = await pool.execute(`
      SELECT v.*, vl.status, vl.entry_time, vl.exit_time
      FROM vehicles v
      LEFT JOIN (
        SELECT vl1.* FROM vehicle_logs vl1
        INNER JOIN (SELECT vehicle_id, MAX(id) as max_id FROM vehicle_logs GROUP BY vehicle_id) vl2
        ON vl1.vehicle_id = vl2.vehicle_id AND vl1.id = vl2.max_id
      ) vl ON v.id = vl.vehicle_id
      WHERE v.id = ? AND v.is_active = TRUE
    `, [req.params.id]);

    if (vehicles.length === 0) return res.status(404).json({ success: false, message: 'Vehicle not found' });

    const [logs] = await pool.execute(`
      SELECT vl.*, u.full_name as guard_name
      FROM vehicle_logs vl
      LEFT JOIN users u ON vl.guard_id = u.id
      WHERE vl.vehicle_id = ?
      ORDER BY vl.created_at DESC
      LIMIT 20
    `, [req.params.id]);

    res.json({ success: true, vehicle: vehicles[0], logs });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /vehicles/:id/qr
router.get('/:id/qr', authenticateToken, async (req, res) => {
  try {
    const [vehicles] = await pool.execute('SELECT qr_code, vehicle_number FROM vehicles WHERE id = ? AND is_active = TRUE', [req.params.id]);
    if (vehicles.length === 0) return res.status(404).json({ success: false, message: 'Vehicle not found' });
    res.json({ success: true, qr_code: vehicles[0].qr_code, vehicle_number: vehicles[0].vehicle_number });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT /vehicles/:id
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { owner_name, vehicle_type, purpose, phone_number, email, notes } = req.body;
    await pool.execute(
      'UPDATE vehicles SET owner_name=?, vehicle_type=?, purpose=?, phone_number=?, email=?, notes=? WHERE id=?',
      [owner_name, vehicle_type, purpose, phone_number || '', email || '', notes || '', req.params.id]
    );
    res.json({ success: true, message: 'Vehicle updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// DELETE /vehicles/:id
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await pool.execute('UPDATE vehicles SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Vehicle removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
