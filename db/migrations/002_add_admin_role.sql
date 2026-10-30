-- Upgrade an existing sample database without dropping its tables or rows.
-- Run once after selecting vehicle_rental. The fleetadmin sample becomes ADMIN.
ALTER TABLE USER_ACCOUNT
  MODIFY role ENUM('CUSTOMER','STAFF','ADMIN') NOT NULL DEFAULT 'CUSTOMER';

UPDATE USER_ACCOUNT ua
JOIN STAFF s ON s.staff_id = ua.user_id
SET ua.role = 'ADMIN'
WHERE ua.username = 'fleetadmin' AND ua.role = 'STAFF';
