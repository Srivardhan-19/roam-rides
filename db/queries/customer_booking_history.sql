-- Customer booking history with login identity and current vehicle details.
SET @customer_id = 1; -- Change to the USER_ACCOUNT / CUSTOMER ID to inspect.

SELECT b.booking_id, ua.username, c.full_name, v.make, v.model,
       b.requested_start_at, b.requested_end_at, b.quoted_rate,
       b.booking_status, b.created_at
FROM BOOKING b
JOIN CUSTOMER c ON c.customer_id = b.customer_id
JOIN USER_ACCOUNT ua ON ua.user_id = c.customer_id
JOIN VEHICLE v ON v.vehicle_id = b.vehicle_id
WHERE b.customer_id = @customer_id
ORDER BY b.created_at DESC, b.booking_id DESC;
