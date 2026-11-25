import { Router } from 'express';
import { pool } from '../config/database.js';
import { deleteVehicle, getCategories, getImage, getVehicles, patchVehicle, postVehicle, postVehicleImage } from '../controllers/vehicles_controller.js';
import { authenticate, requireRole } from '../middleware/auth_middleware.js';

const router = Router();

router.get('/categories', getCategories);
router.get('/', getVehicles);

router.get('/available', async (req, res, next) => {
  const { start, end } = req.query;
  if (!start || !end || Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end)) || new Date(end) <= new Date(start)) {
    return res.status(400).json({ error: 'Provide valid start and end datetimes; end must be after start.' });
  }
  try {
    const sql = `SELECT v.vehicle_id, vc.category_name, v.make, v.model, v.daily_rate, v.operational_status,
        (SELECT vi.image_id FROM VEHICLE_IMAGE vi WHERE vi.vehicle_id = v.vehicle_id ORDER BY vi.display_order LIMIT 1) AS primary_image_id
      FROM VEHICLE v
      JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
      WHERE v.operational_status = 'ACTIVE'
        AND NOT EXISTS (
          SELECT 1 FROM BOOKING b WHERE b.vehicle_id = v.vehicle_id
            AND b.booking_status IN ('PENDING', 'CONFIRMED')
            AND b.requested_start_at < ? AND b.requested_end_at > ?
        )
        AND NOT EXISTS (
          SELECT 1 FROM MAINTENANCE_RECORD m WHERE m.vehicle_id = v.vehicle_id
            AND m.maintenance_status IN ('SCHEDULED','IN_PROGRESS')
            AND m.start_at < ? AND (m.end_at IS NULL OR m.end_at > ?)
        )
      ORDER BY v.daily_rate`;
    const [rows] = await pool.execute(sql, [end, start, end, start]);
    res.json(rows);
  } catch (error) { next(error); }
});

router.get('/:vehicleId/images/:imageId', getImage);
router.post('/', authenticate, requireRole('STAFF'), postVehicle);
router.patch('/:vehicleId', authenticate, requireRole('STAFF'), patchVehicle);
router.post('/:vehicleId/images', authenticate, requireRole('STAFF'), postVehicleImage);
router.delete('/:vehicleId', authenticate, requireRole('ADMIN'), deleteVehicle);

export default router;
