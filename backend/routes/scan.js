const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const parseQRData = (rawData) => {
  try {
    return JSON.parse(rawData);
  } catch {
    return { vehicle_number: rawData.trim().toUpperCase() };
  }
};

const findVehicle = async (qrData) => {
  const parsed = parseQRData(qrData);
  let vehicles;
  if (parsed.id) {
    [vehicles] = await pool.execute(
      'SELECT * FROM vehicles WHERE id = ? AND is_active = TRUE', [parsed.id]
    );
  }
  if (!vehicles || vehicles.length === 0) {
    const vNum = parsed.vehicle_number || (parsed.id && parsed.id.toString());
    if (vNum) {
      [vehicles] = await pool.execute(
        'SELECT * FROM vehicles WHERE vehicle_number = ? AND is_active = TRUE',
        [vNum.toUpperCase()]
      );
    }
  }
  return vehicles && vehicles.length > 0 ? vehicles[0] : null;
};

const getLatestLog = async (vehicleId) => {
  const [logs] = await pool.execute(
    'SELECT * FROM vehicle_logs WHERE vehicle_id = ? ORDER BY id DESC LIMIT 1',
    [vehicleId]
  );
  return logs.length > 0 ? logs[0] : null;
};

router.post('/scan-entry', authenticateToken, async (req, res) => {
  try {
    const { qr_data } = req.body;
    if (!qr_data) return res.status(400).json({ success: false, message: 'QR data required' });

    const vehicle = await findVehicle(qr_data);
    if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not registered in system' });

    const latestLog = await getLatestLog(vehicle.id);

    if (latestLog && latestLog.status === 'INSIDE') {
      return res.json({
        success: false,
        already_inside: true,
        message: 'Vehicle is already inside the premises',
        vehicle: {
          id: vehicle.id,
          vehicle_number: vehicle.vehicle_number,
          owner_name: vehicle.owner_name,
          vehicle_type: vehicle.vehicle_type,
          purpose: vehicle.purpose
        },
        entry_time: latestLog.entry_time
      });
    }

    const now = new Date();
    if (latestLog && !latestLog.entry_time) {
      await pool.execute(
        'UPDATE vehicle_logs SET entry_time = ?, status = ?, entry_guard_id = ?, guard_id = ? WHERE id = ?',
        [now, 'INSIDE', req.user.id, req.user.id, latestLog.id]
      );
    } else {
      await pool.execute(
        'INSERT INTO vehicle_logs (vehicle_id, entry_time, status, guard_id, entry_guard_id) VALUES (?, ?, ?, ?, ?)',
        [vehicle.id, now, 'INSIDE', req.user.id, req.user.id]
      );
    }

    res.json({
      success: true,
      action: 'ENTRY',
      message: 'Vehicle entry recorded successfully',
      vehicle: {
        id: vehicle.id,
        vehicle_number: vehicle.vehicle_number,
        owner_name: vehicle.owner_name,
        vehicle_type: vehicle.vehicle_type,
        purpose: vehicle.purpose
      },
      entry_time: now,
      guard: req.user.full_name || req.user.username
    });
  } catch (error) {
    console.error('Scan entry error:', error);
    res.status(500).json({ success: false, message: 'Server error during entry scan' });
  }
});

router.post('/scan-exit', authenticateToken, async (req, res) => {
  try {
    const { qr_data } = req.body;
    if (!qr_data) return res.status(400).json({ success: false, message: 'QR data required' });

    const vehicle = await findVehicle(qr_data);
    if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not registered in system' });

    const latestLog = await getLatestLog(vehicle.id);

    if (!latestLog || latestLog.status === 'OUTSIDE') {
      return res.json({
        success: false,
        already_outside: true,
        message: 'Vehicle is already outside — no active entry found',
        vehicle: {
          id: vehicle.id,
          vehicle_number: vehicle.vehicle_number,
          owner_name: vehicle.owner_name,
          vehicle_type: vehicle.vehicle_type,
          purpose: vehicle.purpose
        }
      });
    }

    const now = new Date();
    await pool.execute(
      'UPDATE vehicle_logs SET exit_time = ?, status = ?, exit_guard_id = ? WHERE id = ?',
      [now, 'OUTSIDE', req.user.id, latestLog.id]
    );

    const duration = latestLog.entry_time
      ? Math.round((now - new Date(latestLog.entry_time)) / 60000)
      : null;

    res.json({
      success: true,
      action: 'EXIT',
      message: 'Vehicle exit recorded successfully',
      vehicle: {
        id: vehicle.id,
        vehicle_number: vehicle.vehicle_number,
        owner_name: vehicle.owner_name,
        vehicle_type: vehicle.vehicle_type,
        purpose: vehicle.purpose
      },
      entry_time: latestLog.entry_time,
      exit_time: now,
      duration_minutes: duration,
      guard: req.user.full_name || req.user.username
    });
  } catch (error) {
    console.error('Scan exit error:', error);
    res.status(500).json({ success: false, message: 'Server error during exit scan' });
  }
});

router.get('/status/:vehicle_number', authenticateToken, async (req, res) => {
  try {
    const [vehicles] = await pool.execute(
      'SELECT * FROM vehicles WHERE vehicle_number = ? AND is_active = TRUE',
      [req.params.vehicle_number.toUpperCase()]
    );
    if (vehicles.length === 0) return res.status(404).json({ success: false, message: 'Vehicle not found' });

    const latestLog = await getLatestLog(vehicles[0].id);
    res.json({
      success: true,
      vehicle: vehicles[0],
      status: latestLog ? latestLog.status : 'OUTSIDE',
      last_entry: latestLog?.entry_time,
      last_exit: latestLog?.exit_time
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;