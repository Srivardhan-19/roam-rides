-- Monthly collected rental/damage/late charges and refunds.
-- Deposits are excluded from revenue; refunds are reported separately.
SELECT DATE_FORMAT(recorded_at, '%Y-%m') AS report_month,
       SUM(CASE
         WHEN payment_status = 'SUCCEEDED'
          AND transaction_type IN ('RENTAL_CHARGE', 'DAMAGE_CHARGE', 'LATE_FEE')
         THEN amount ELSE 0 END) AS collected_revenue,
       SUM(CASE
         WHEN payment_status = 'SUCCEEDED' AND transaction_type = 'REFUND'
         THEN amount ELSE 0 END) AS refunds,
       SUM(CASE WHEN payment_status = 'PENDING' THEN amount ELSE 0 END) AS pending_amount
FROM PAYMENT_TRANSACTION
GROUP BY DATE_FORMAT(recorded_at, '%Y-%m')
ORDER BY report_month;
