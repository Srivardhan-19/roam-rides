-- Maintenance workload and costs by vehicle.
SELECT v.vehicle_id, v.make, v.model,
       COUNT(m.maintenance_id) AS maintenance_events,
       SUM(CASE WHEN m.maintenance_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_events,
       COALESCE(SUM(CASE WHEN m.maintenance_status = 'COMPLETED' THEN m.cost ELSE 0 END), 0) AS completed_maintenance_cost
FROM VEHICLE v
LEFT JOIN MAINTENANCE_RECORD m ON m.vehicle_id = v.vehicle_id
GROUP BY v.vehicle_id, v.make, v.model
ORDER BY completed_maintenance_cost DESC, maintenance_events DESC;
