import { Router } from 'express';
import { pool } from '../config/database.js';
import { authenticate, requireRole } from '../middleware/auth_middleware.js';
import { cancelBooking } from '../controllers/bookings_controller.js';

const router = Router();

router.patch('/:bookingId/cancel', authenticate, requireRole('CUSTOMER'), cancelBooking);

// GET /api/bookings/pending: demo staff view of requests awaiting a decision.
router.get('/pending', authenticate, requireRole('STAFF'), async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.booking_id, b.customer_id, c.full_name, b.vehicle_id,
              v.make, v.model, vc.category_name, b.requested_start_at,
              b.requested_end_at, b.quoted_rate, b.booking_status
       FROM BOOKING b
       JOIN CUSTOMER c ON c.customer_id = b.customer_id
       JOIN VEHICLE v ON v.vehicle_id = b.vehicle_id
       JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
       WHERE b.booking_status = 'PENDING'
       ORDER BY b.created_at, b.booking_id`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/bookings/:bookingId/status with { "status": "CONFIRMED" | "REJECTED" }.
router.patch('/:bookingId/status', authenticate, requireRole('STAFF'), async (req, res, next) => {
  const bookingId = Number(req.params.bookingId);
  const { status } = req.body;
  if (!Number.isInteger(bookingId) || bookingId < 1 || !['CONFIRMED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ error: 'Provide a valid booking ID and status (CONFIRMED or REJECTED).' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [bookings] = await connection.execute(
      `SELECT booking_id, vehicle_id, requested_start_at, requested_end_at, booking_status
       FROM BOOKING WHERE booking_id = ? FOR UPDATE`,
      [bookingId]
    );
    if (!bookings.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const booking = bookings[0];
    if (booking.booking_status !== 'PENDING') {
      await connection.rollback();
      return res.status(409).json({ error: `Booking is already ${booking.booking_status}.` });
    }

    if (status === 'CONFIRMED') {
      const [vehicles] = await connection.execute(
        `SELECT operational_status FROM VEHICLE WHERE vehicle_id = ? FOR UPDATE`,
        [booking.vehicle_id]
      );
      if (!vehicles.length || vehicles[0].operational_status !== 'ACTIVE') {
        await connection.rollback();
        return res.status(409).json({ error: 'Vehicle is not active and cannot be confirmed.' });
      }

      const [conflicts] = await connection.execute(
        `SELECT booking_id, requested_start_at, requested_end_at FROM BOOKING
         WHERE vehicle_id = ? AND booking_id <> ? AND booking_status IN ('PENDING', 'CONFIRMED')
           AND requested_start_at < ? AND requested_end_at > ?
         ORDER BY requested_start_at LIMIT 1`,
        [booking.vehicle_id, bookingId, booking.requested_end_at, booking.requested_start_at]
      );
      const [maintenance] = await connection.execute(
        `SELECT maintenance_id, start_at, end_at FROM MAINTENANCE_RECORD
         WHERE vehicle_id = ? AND maintenance_status IN ('SCHEDULED', 'IN_PROGRESS')
           AND start_at < ? AND (end_at IS NULL OR end_at > ?)
         LIMIT 1`,
        [booking.vehicle_id, booking.requested_end_at, booking.requested_start_at]
      );
      if (conflicts.length || maintenance.length) {
        await connection.rollback();
        if (conflicts.length) {
          return res.status(409).json({
            error: 'This vehicle is already reserved for part of your selected time.',
            conflict_period: {
              start: conflicts[0].requested_start_at,
              end: conflicts[0].requested_end_at
            }
          });
        }
        return res.status(409).json({
          error: 'This vehicle is scheduled for maintenance during part of your selected time.',
          conflict_period: { start: maintenance[0].start_at, end: maintenance[0].end_at }
        });
      }
    }

    await connection.execute(
      `UPDATE BOOKING SET booking_status = ? WHERE booking_id = ?`,
      [status, bookingId]
    );
    await connection.commit();
    res.json({ booking_id: bookingId, booking_status: status });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    connection?.release();
  }
});

// GET /api/bookings: the signed-in customer can only see their own history.
router.get('/', authenticate, requireRole('CUSTOMER'), async (req, res, next) => {
  const customerId = req.auth.userId;
  try {
    const [rows] = await pool.execute(
      `SELECT b.booking_id, b.requested_start_at, b.requested_end_at,
              b.quoted_rate, b.booking_status, v.make, v.model,
              vc.category_name
       FROM BOOKING b
       JOIN VEHICLE v ON v.vehicle_id = b.vehicle_id
       JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
       WHERE b.customer_id = ?
       ORDER BY b.created_at DESC, b.booking_id DESC`,
      [customerId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// POST /api/bookings: create a rental request as PENDING.
router.post('/', authenticate, requireRole('CUSTOMER'), async (req, res, next) => {
  const { vehicle_id, start, end } = req.body;
  const customerId = req.auth.userId;
  const vehicleId = Number(vehicle_id);

  if (!Number.isInteger(customerId) || customerId < 1 || !Number.isInteger(vehicleId) || vehicleId < 1 ||
      typeof start !== 'string' || typeof end !== 'string' ||
      Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end)) || new Date(end) <= new Date(start)) {
    return res.status(400).json({ error: 'Provide valid customer_id, vehicle_id, start, and end values.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock this vehicle row while checking availability and creating the request.
    const [vehicles] = await connection.execute(
      `SELECT vehicle_id, daily_rate, operational_status
       FROM VEHICLE WHERE vehicle_id = ? FOR UPDATE`,
      [vehicleId]
    );
    if (!vehicles.length || vehicles[0].operational_status !== 'ACTIVE') {
      await connection.rollback();
      return res.status(409).json({ error: 'Vehicle does not exist or is not currently active.' });
    }

    const [conflicts] = await connection.execute(
      `SELECT booking_id, requested_start_at, requested_end_at FROM BOOKING
       WHERE vehicle_id = ? AND booking_status IN ('PENDING', 'CONFIRMED')
         AND requested_start_at < ? AND requested_end_at > ?
       ORDER BY requested_start_at LIMIT 1`,
      [vehicleId, end, start]
    );
    const [maintenance] = await connection.execute(
      `SELECT maintenance_id, start_at, end_at FROM MAINTENANCE_RECORD
       WHERE vehicle_id = ? AND maintenance_status IN ('SCHEDULED','IN_PROGRESS')
         AND start_at < ? AND (end_at IS NULL OR end_at > ?)
       LIMIT 1`,
      [vehicleId, end, start]
    );
    if (conflicts.length || maintenance.length) {
      await connection.rollback();
      if (conflicts.length) {
        return res.status(409).json({
          error: 'This vehicle is already reserved for part of your selected time.',
          conflict_period: {
            start: conflicts[0].requested_start_at,
            end: conflicts[0].requested_end_at
          }
        });
      }
      return res.status(409).json({
        error: 'This vehicle is scheduled for maintenance during part of your selected time.',
        conflict_period: { start: maintenance[0].start_at, end: maintenance[0].end_at }
      });
    }

    const [result] = await connection.execute(
      `INSERT INTO BOOKING
       (customer_id, vehicle_id, requested_start_at, requested_end_at, quoted_rate, booking_status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [customerId, vehicleId, start.replace('T', ' '), end.replace('T', ' '), vehicles[0].daily_rate]
    );
    await connection.commit();
    res.status(201).json({ booking_id: result.insertId, booking_status: 'PENDING' });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Customer or vehicle ID does not exist.' });
    }
    next(error);
  } finally {
    connection?.release();
  }
});

export default router;
