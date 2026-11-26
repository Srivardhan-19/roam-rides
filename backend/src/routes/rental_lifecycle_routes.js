import { Router } from 'express';
import { pool } from '../config/database.js';
import { authenticate, requireRole } from '../middleware/auth_middleware.js';

const router = Router();
router.use(authenticate, requireRole('STAFF'));

// GET /api/rentals/confirmed: confirmed bookings awaiting pickup or return.
router.get('/confirmed', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.booking_id, c.full_name, v.make, v.model,
              b.requested_start_at, b.requested_end_at,
              p.pickup_id, p.actual_pickup_at,
              r.return_id, r.actual_return_at
       FROM BOOKING b
       JOIN CUSTOMER c ON c.customer_id = b.customer_id
       JOIN VEHICLE v ON v.vehicle_id = b.vehicle_id
       LEFT JOIN PICKUP_RECORD p ON p.booking_id = b.booking_id
       LEFT JOIN RETURN_RECORD r ON r.booking_id = b.booking_id
       WHERE b.booking_status = 'CONFIRMED'
       ORDER BY b.requested_start_at, b.booking_id`
    );
    res.json(rows);
  } catch (error) { next(error); }
});

// GET /api/rentals/history: completed and in-progress inspection/damage history.
router.get('/history', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.booking_id, v.make, v.model, vi.inspection_id, vi.inspection_stage,
              vi.inspected_at, vi.condition_notes, vi.damage_found,
              dr.damage_id, dr.description AS damage_description, dr.estimated_cost,
              dr.final_cost, dr.resolution_status
       FROM VEHICLE_INSPECTION vi JOIN BOOKING b ON b.booking_id = vi.booking_id
       JOIN VEHICLE v ON v.vehicle_id = b.vehicle_id
       LEFT JOIN DAMAGE_REPORT dr ON dr.inspection_id = vi.inspection_id
       ORDER BY vi.inspected_at DESC, vi.inspection_id DESC, dr.damage_id`
    );
    res.json(rows);
  } catch (error) { next(error); }
});

router.patch('/damage/:damageId/status', async (req, res, next) => {
  const damageId = Number(req.params.damageId);
  const { status, estimated_cost, final_cost } = req.body;
  const allowed = ['OPEN', 'RESOLVED'];
  const estimate = estimated_cost == null || estimated_cost === '' ? null : Number(estimated_cost);
  const final = final_cost == null || final_cost === '' ? null : Number(final_cost);
  if (!Number.isInteger(damageId) || damageId < 1 || !allowed.includes(status) ||
      (estimate !== null && (!Number.isFinite(estimate) || estimate < 0)) ||
      (final !== null && (!Number.isFinite(final) || final < 0))) {
    return res.status(400).json({ error: 'Provide a valid damage ID, resolution status, and non-negative optional costs.' });
  }
  try {
    const [result] = await pool.execute(
      'UPDATE DAMAGE_REPORT SET resolution_status = ?, estimated_cost = ?, final_cost = ? WHERE damage_id = ?',
      [status, estimate, final, damageId]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Damage report not found.' });
    res.json({ damage_id: damageId, resolution_status: status });
  } catch (error) { next(error); }
});

// POST /api/rentals/:bookingId/pickup records pickup plus pickup inspection atomically.
router.post('/:bookingId/pickup', async (req, res, next) => {
  const bookingId = Number(req.params.bookingId);
  const odometer = Number(req.body.odometer);
  const condition = String(req.body.condition_notes || '').trim();
  const fuel = req.body.fuel_or_charge_level || null;
  const damageDescription = String(req.body.damage_description || '').trim();
  if (!Number.isInteger(bookingId) || bookingId < 1 || !Number.isFinite(odometer) || odometer < 0 || !condition) {
    return res.status(400).json({ error: 'Provide a valid booking ID, non-negative odometer, and condition notes.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT b.booking_status, b.vehicle_id FROM BOOKING b WHERE b.booking_id = ? FOR UPDATE`, [bookingId]
    );
    if (!rows.length) { await connection.rollback(); return res.status(404).json({ error: 'Booking not found.' }); }
    if (rows[0].booking_status !== 'CONFIRMED') { await connection.rollback(); return res.status(409).json({ error: 'Only confirmed bookings can be picked up.' }); }

    const [existing] = await connection.execute('SELECT pickup_id FROM PICKUP_RECORD WHERE booking_id = ?', [bookingId]);
    if (existing.length) { await connection.rollback(); return res.status(409).json({ error: 'Pickup was already recorded.' }); }

    const [pickupResult] = await connection.execute(
      `INSERT INTO PICKUP_RECORD (booking_id, actual_pickup_at, odometer, fuel_or_charge_level, condition_notes)
       VALUES (?, COALESCE(?, CURRENT_TIMESTAMP), ?, ?, ?)`,
      [bookingId, req.body.actual_at || null, odometer, fuel, condition]
    );
    const [inspectionResult] = await connection.execute(
      `INSERT INTO VEHICLE_INSPECTION (booking_id, inspection_stage, inspected_at, condition_notes, damage_found)
       VALUES (?, 'PICKUP', COALESCE(?, CURRENT_TIMESTAMP), ?, ?)` ,
      [bookingId, req.body.actual_at || null, condition, damageDescription ? 1 : 0]
    );
    if (damageDescription) {
      await connection.execute(
        `INSERT INTO DAMAGE_REPORT (inspection_id, description, resolution_status)
         VALUES (?, ?, 'OPEN')`, [inspectionResult.insertId, damageDescription]
      );
    }
    await connection.execute('UPDATE VEHICLE SET current_odometer = GREATEST(current_odometer, ?) WHERE vehicle_id = ?', [odometer, rows[0].vehicle_id]);
    await connection.commit();
    res.status(201).json({ booking_id: bookingId, pickup_id: pickupResult.insertId, message: 'Pickup and inspection recorded.' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally { connection?.release(); }
});

// POST /api/rentals/:bookingId/return records return, return inspection, and completes booking atomically.
router.post('/:bookingId/return', async (req, res, next) => {
  const bookingId = Number(req.params.bookingId);
  const odometer = Number(req.body.odometer);
  const condition = String(req.body.condition_notes || '').trim();
  const fuel = req.body.fuel_or_charge_level || null;
  const lateFee = Number(req.body.late_fee || 0);
  const damageDescription = String(req.body.damage_description || '').trim();
  if (!Number.isInteger(bookingId) || bookingId < 1 || !Number.isFinite(odometer) || odometer < 0 || !condition || !Number.isFinite(lateFee) || lateFee < 0) {
    return res.status(400).json({ error: 'Provide a valid booking ID, non-negative odometer/late fee, and condition notes.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT booking_status, vehicle_id FROM BOOKING WHERE booking_id = ? FOR UPDATE`, [bookingId]
    );
    if (!rows.length) { await connection.rollback(); return res.status(404).json({ error: 'Booking not found.' }); }
    if (rows[0].booking_status !== 'CONFIRMED') { await connection.rollback(); return res.status(409).json({ error: 'Only confirmed rentals can be returned.' }); }
    const [pickups] = await connection.execute(
      'SELECT actual_pickup_at, odometer FROM PICKUP_RECORD WHERE booking_id = ? FOR UPDATE', [bookingId]
    );
    if (!pickups.length) { await connection.rollback(); return res.status(409).json({ error: 'Record pickup before recording a return.' }); }
    const [existing] = await connection.execute('SELECT return_id FROM RETURN_RECORD WHERE booking_id = ?', [bookingId]);
    if (existing.length) { await connection.rollback(); return res.status(409).json({ error: 'Return was already recorded.' }); }
    if (odometer < Number(pickups[0].odometer)) { await connection.rollback(); return res.status(400).json({ error: 'Return odometer cannot be less than pickup odometer.' }); }

    const [returnResult] = await connection.execute(
      `INSERT INTO RETURN_RECORD (booking_id, actual_return_at, odometer, fuel_or_charge_level, condition_notes, late_fee)
       VALUES (?, COALESCE(?, CURRENT_TIMESTAMP), ?, ?, ?, ?)`,
      [bookingId, req.body.actual_at || null, odometer, fuel, condition, lateFee]
    );
    const [inspectionResult] = await connection.execute(
      `INSERT INTO VEHICLE_INSPECTION (booking_id, inspection_stage, inspected_at, condition_notes, damage_found)
       VALUES (?, 'RETURN', COALESCE(?, CURRENT_TIMESTAMP), ?, ?)` ,
      [bookingId, req.body.actual_at || null, condition, damageDescription ? 1 : 0]
    );
    if (damageDescription) {
      await connection.execute(
        `INSERT INTO DAMAGE_REPORT (inspection_id, description, resolution_status)
         VALUES (?, ?, 'OPEN')`, [inspectionResult.insertId, damageDescription]
      );
    }
    await connection.execute('UPDATE VEHICLE SET current_odometer = GREATEST(current_odometer, ?) WHERE vehicle_id = ?', [odometer, rows[0].vehicle_id]);
    await connection.execute("UPDATE BOOKING SET booking_status = 'COMPLETED' WHERE booking_id = ?", [bookingId]);
    await connection.commit();
    res.status(201).json({ booking_id: bookingId, return_id: returnResult.insertId, booking_status: 'COMPLETED', message: 'Return and inspection recorded.' });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally { connection?.release(); }
});

export default router;
