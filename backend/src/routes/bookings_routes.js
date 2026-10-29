// Placeholder: routes for booking-related requests.
import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

router.post('/', async (req, res, next) => {
  const { customer_id, vehicle_id, start, end } = req.body;

  if (
    !Number.isInteger(Number(customer_id)) ||
    !Number.isInteger(Number(vehicle_id)) ||
    !start ||
    !end ||
    new Date(end) <= new Date(start)
  ) {
    return res.status(400).json({ error: 'Check the customer, vehicle, and rental dates.' });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [vehicles] = await connection.execute(
      `SELECT daily_rate, operational_status
       FROM VEHICLE WHERE vehicle_id = ? FOR UPDATE`,
      [vehicle_id]
    );

    if (!vehicles.length || vehicles[0].operational_status !== 'ACTIVE') {
      await connection.rollback();
      return res.status(409).json({ error: 'This vehicle is not currently active.' });
    }

    const [conflicts] = await connection.execute(
      `SELECT booking_id FROM BOOKING
       WHERE vehicle_id = ?
         AND booking_status = 'CONFIRMED'
         AND requested_start_at < ?
         AND requested_end_at > ?
       LIMIT 1`,
      [vehicle_id, end.replace('T', ' '), start.replace('T', ' ')]
    );

    if (conflicts.length) {
      await connection.rollback();
      return res.status(409).json({ error: 'This vehicle is already booked for those dates.' });
    }

    const [result] = await connection.execute(
      `INSERT INTO BOOKING
       (customer_id, vehicle_id, requested_start_at, requested_end_at, quoted_rate, booking_status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [
        customer_id,
        vehicle_id,
        start.replace('T', ' '),
        end.replace('T', ' '),
        vehicles[0].daily_rate
      ]
    );

    await connection.commit();
    res.status(201).json({
      booking_id: result.insertId,
      booking_status: 'PENDING'
    });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    connection?.release();
  }
});

export default router;