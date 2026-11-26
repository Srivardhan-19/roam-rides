import { Router } from 'express';
import { pool } from '../config/database.js';
import { authenticate, requireRole } from '../middleware/auth_middleware.js';

const router = Router();
router.use(authenticate, requireRole('STAFF'));

router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT m.maintenance_id, m.vehicle_id, v.make, v.model, m.start_at, m.end_at,
              m.maintenance_status, m.description, m.cost
       FROM MAINTENANCE_RECORD m JOIN VEHICLE v ON v.vehicle_id = m.vehicle_id
       ORDER BY m.start_at DESC, m.maintenance_id DESC`
    );
    res.json(rows);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  const vehicleId = Number(req.body.vehicle_id);
  const { start_at, end_at, description } = req.body;
  const cost = req.body.cost === '' || req.body.cost == null ? null : Number(req.body.cost);
  if (!Number.isInteger(vehicleId) || vehicleId < 1 || !start_at || !description?.trim() ||
      (end_at && new Date(end_at) <= new Date(start_at)) || (cost !== null && (!Number.isFinite(cost) || cost < 0))) {
    return res.status(400).json({ error: 'Provide a vehicle, valid maintenance dates, a description, and a non-negative optional cost.' });
  }
  try {
    const [result] = await pool.execute(
      `INSERT INTO MAINTENANCE_RECORD (vehicle_id, start_at, end_at, maintenance_status, description, cost)
       VALUES (?, ?, ?, 'SCHEDULED', ?, ?)`,
      [vehicleId, start_at.replace('T', ' '), end_at ? end_at.replace('T', ' ') : null, description.trim(), cost]
    );
    res.status(201).json({ maintenance_id: result.insertId, maintenance_status: 'SCHEDULED' });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'Vehicle does not exist.' });
    next(error);
  }
});

router.patch('/:maintenanceId/status', async (req, res, next) => {
  const id = Number(req.params.maintenanceId);
  const { status } = req.body;
  if (!Number.isInteger(id) || id < 1 || !['IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ error: 'Provide a valid maintenance ID and status.' });
  }
  try {
    const [result] = await pool.execute('UPDATE MAINTENANCE_RECORD SET maintenance_status = ? WHERE maintenance_id = ?', [status, id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Maintenance record not found.' });
    res.json({ maintenance_id: id, maintenance_status: status });
  } catch (error) { next(error); }
});

export default router;
