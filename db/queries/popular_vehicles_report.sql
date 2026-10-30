-- Completed rentals per vehicle, with rental charge totals and current status.
SELECT v.vehicle_id, vc.category_name, v.make, v.model,
       COUNT(DISTINCT CASE WHEN b.booking_status = 'COMPLETED' THEN b.booking_id END) AS completed_rentals,
       COALESCE(SUM(CASE
         WHEN p.payment_status = 'SUCCEEDED' AND p.transaction_type = 'RENTAL_CHARGE'
         THEN p.amount ELSE 0 END), 0) AS rental_charges_collected
FROM VEHICLE v
JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
LEFT JOIN BOOKING b ON b.vehicle_id = v.vehicle_id
LEFT JOIN PAYMENT_TRANSACTION p ON p.booking_id = b.booking_id
GROUP BY v.vehicle_id, vc.category_name, v.make, v.model
ORDER BY completed_rentals DESC, rental_charges_collected DESC, v.vehicle_id;
