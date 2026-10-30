-- Vehicle utilization in a chosen period, based on confirmed/completed bookings.
-- Partial days are counted as fractions. Interval is [period_start, period_end).
SET @period_start = '2026-01-01 00:00:00';
SET @period_end = '2027-01-01 00:00:00';

WITH booking_days AS (
  SELECT b.vehicle_id,
         SUM(GREATEST(0, TIMESTAMPDIFF(SECOND,
           GREATEST(b.requested_start_at, @period_start),
           LEAST(b.requested_end_at, @period_end)))) / 86400 AS booked_days
  FROM BOOKING b
  WHERE b.booking_status IN ('CONFIRMED', 'COMPLETED')
    AND b.requested_start_at < @period_end
    AND b.requested_end_at > @period_start
  GROUP BY b.vehicle_id
)
SELECT v.vehicle_id, v.make, v.model,
       ROUND(COALESCE(bd.booked_days, 0), 2) AS booked_days,
       ROUND(TIMESTAMPDIFF(SECOND, @period_start, @period_end) / 86400, 2) AS period_days,
       ROUND(100 * COALESCE(bd.booked_days, 0) /
         NULLIF(TIMESTAMPDIFF(SECOND, @period_start, @period_end) / 86400, 0), 2) AS booked_percent
FROM VEHICLE v
LEFT JOIN booking_days bd ON bd.vehicle_id = v.vehicle_id
ORDER BY booked_percent DESC, v.vehicle_id;
