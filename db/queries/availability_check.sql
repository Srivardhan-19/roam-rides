-- Find vehicles available for the requested half-open interval [start, end).
-- A booking conflicts when existing_start < requested_end AND existing_end > requested_start.
SET @requested_start = '2026-11-05 09:00:00';
SET @requested_end = '2026-11-06 09:00:00';

SELECT v.vehicle_id, vc.category_name, v.make, v.model, v.daily_rate
FROM VEHICLE v
JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
WHERE v.operational_status = 'ACTIVE'
  AND @requested_end > @requested_start
  AND NOT EXISTS (
    SELECT 1
    FROM BOOKING b
    WHERE b.vehicle_id = v.vehicle_id
      AND b.booking_status = 'CONFIRMED'
      AND b.requested_start_at < @requested_end
      AND b.requested_end_at > @requested_start
  )
  AND NOT EXISTS (
    SELECT 1
    FROM MAINTENANCE_RECORD m
    WHERE m.vehicle_id = v.vehicle_id
      AND m.maintenance_status IN ('SCHEDULED', 'IN_PROGRESS')
      AND m.start_at < @requested_end
      AND (m.end_at IS NULL OR m.end_at > @requested_start)
  )
ORDER BY v.daily_rate, v.vehicle_id;
