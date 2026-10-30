-- Per-booking ledger summary. Deposits/refunds are shown separately from charges.
SELECT b.booking_id, c.full_name, v.make, v.model,
       COALESCE(SUM(CASE
         WHEN p.payment_status = 'SUCCEEDED'
          AND p.transaction_type IN ('RENTAL_CHARGE', 'DAMAGE_CHARGE', 'LATE_FEE')
         THEN p.amount ELSE 0 END), 0) AS succeeded_charges,
       COALESCE(SUM(CASE
         WHEN p.payment_status = 'SUCCEEDED' AND p.transaction_type = 'DEPOSIT'
         THEN p.amount ELSE 0 END), 0) AS deposits_received,
       COALESCE(SUM(CASE
         WHEN p.payment_status = 'SUCCEEDED' AND p.transaction_type = 'REFUND'
         THEN p.amount ELSE 0 END), 0) AS refunds_paid,
       COALESCE(SUM(CASE WHEN p.payment_status = 'PENDING' THEN p.amount ELSE 0 END), 0) AS pending_amount
FROM BOOKING b
JOIN CUSTOMER c ON c.customer_id = b.customer_id
JOIN VEHICLE v ON v.vehicle_id = b.vehicle_id
LEFT JOIN PAYMENT_TRANSACTION p ON p.booking_id = b.booking_id
GROUP BY b.booking_id, c.full_name, v.make, v.model
ORDER BY b.booking_id DESC;
