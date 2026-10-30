-- Search active vehicles by optional category and maximum daily rate.
-- MySQL 8.0+; edit the variables and run this file in vehicle_rental.
SET @category_id = NULL; -- Example: 1 for motorcycles; NULL means any category.
SET @max_daily_rate = NULL; -- Example: 2500.00; NULL means no price ceiling.

SELECT v.vehicle_id, vc.category_name, v.make, v.model,
       v.manufacturing_year, v.fuel_type, v.transmission_type,
       v.seating_capacity, v.daily_rate
FROM VEHICLE v
JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
WHERE v.operational_status = 'ACTIVE'
  AND (@category_id IS NULL OR v.category_id = @category_id)
  AND (@max_daily_rate IS NULL OR v.daily_rate <= @max_daily_rate)
ORDER BY v.daily_rate, v.make, v.model;
