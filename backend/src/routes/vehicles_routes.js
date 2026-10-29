import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

// GET /api/vehicles
router.get('/', async (_req, res, next) => {
  try {
    const [vehicles] = await pool.execute(`
      SELECT
        v.vehicle_id,
        vc.category_name,
        v.registration_number,
        v.make,
        v.model,
        v.manufacturing_year,
        v.fuel_type,
        v.transmission_type,
        v.seating_capacity,
        v.daily_rate,
        v.operational_status
      FROM VEHICLE v
      JOIN VEHICLE_CATEGORY vc
        ON vc.category_id = v.category_id
      ORDER BY v.vehicle_id
    `);

    res.json(vehicles);
  } catch (error) {
    next(error);
  }
});

// GET /api/vehicles/available?start=...&end=...
router.get('/available', async (req, res, next) => {
  const { start, end } = req.query;

  if (
    typeof start !== 'string' ||
    typeof end !== 'string' ||
    Number.isNaN(Date.parse(start)) ||
    Number.isNaN(Date.parse(end)) ||
    new Date(end) <= new Date(start)
  ) {
    return res.status(400).json({
      error: 'Provide valid start and end datetimes; end must be after start.'
    });
  }

  try {
    const [vehicles] = await pool.execute(
      `SELECT v.vehicle_id, vc.category_name, v.make, v.model, v.daily_rate
       FROM VEHICLE v
       JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
       WHERE v.operational_status = 'ACTIVE'
         AND NOT EXISTS (
           SELECT 1
           FROM BOOKING b
           WHERE b.vehicle_id = v.vehicle_id
             AND b.booking_status = 'CONFIRMED'
             AND b.requested_start_at < ?
             AND b.requested_end_at > ?
         )
         AND NOT EXISTS (
           SELECT 1
           FROM MAINTENANCE_RECORD m
           WHERE m.vehicle_id = v.vehicle_id
             AND m.maintenance_status IN ('SCHEDULED', 'IN_PROGRESS')
             AND m.start_at < ?
             AND (m.end_at IS NULL OR m.end_at > ?)
         )
       ORDER BY v.daily_rate`,
      [end, start, end, start]
    );

    res.json(vehicles);
  } catch (error) {
    next(error);
  }
});

export default router;