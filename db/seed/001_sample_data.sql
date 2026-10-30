-- Sample data: run after schema/001_create_tables.sql.
-- All records are fictional; sample accounts all use password: RoamDemo123!
-- The password_hash values are scrypt hashes; production passwords must be newly salted.
-- SAMPLE DATA: parent rows first, then rows that reference them.
INSERT INTO USER_ACCOUNT (user_id, username, email, password_hash, role, account_status) VALUES
(1,'aarav','aarav@example.test','scrypt$roam-demo-salt$42e0578528bc594dda1cd87e2a001a9f17e0a0263778564ae0689bf4cde660186a7f0a085435f339f6da9abe0beb7c7641ab3fc81ddc9726334c6f4be5a4650f','CUSTOMER','ACTIVE'),
(2,'diya','diya@example.test','scrypt$roam-demo-salt$42e0578528bc594dda1cd87e2a001a9f17e0a0263778564ae0689bf4cde660186a7f0a085435f339f6da9abe0beb7c7641ab3fc81ddc9726334c6f4be5a4650f','CUSTOMER','ACTIVE'),
(3,'kabir','kabir@example.test','scrypt$roam-demo-salt$42e0578528bc594dda1cd87e2a001a9f17e0a0263778564ae0689bf4cde660186a7f0a085435f339f6da9abe0beb7c7641ab3fc81ddc9726334c6f4be5a4650f','CUSTOMER','ACTIVE'),
(4,'mira','mira@example.test','scrypt$roam-demo-salt$42e0578528bc594dda1cd87e2a001a9f17e0a0263778564ae0689bf4cde660186a7f0a085435f339f6da9abe0beb7c7641ab3fc81ddc9726334c6f4be5a4650f','CUSTOMER','ACTIVE'),
(5,'fleetadmin','staff@example.test','scrypt$roam-demo-salt$42e0578528bc594dda1cd87e2a001a9f17e0a0263778564ae0689bf4cde660186a7f0a085435f339f6da9abe0beb7c7641ab3fc81ddc9726334c6f4be5a4650f','STAFF','ACTIVE');

INSERT INTO CUSTOMER (customer_id, full_name, phone, address) VALUES
(1,'Aarav Mehta','+91-9000000001','Bengaluru'),
(2,'Diya Nair','+91-9000000002','Bengaluru'),
(3,'Kabir Rao','+91-9000000003','Mysuru'),
(4,'Mira Shah','+91-9000000004','Bengaluru');

INSERT INTO STAFF (staff_id, full_name, staff_title) VALUES
(5,'Roam Fleet Admin','Fleet Manager');

INSERT INTO VEHICLE_CATEGORY (category_id,category_name,vehicle_class,description) VALUES
(1,'Motorcycle','TWO_WHEELER','Standard motorcycles'),
(2,'Scooter','TWO_WHEELER','Automatic scooters'),
(3,'Hatchback','FOUR_WHEELER','Compact hatchback cars'),
(4,'Sedan','FOUR_WHEELER','Four-door sedan cars'),
(5,'SUV','FOUR_WHEELER','Sport utility vehicles');

INSERT INTO VEHICLE (vehicle_id,category_id,created_by_staff_id,registration_number,make,model,manufacturing_year,fuel_type,transmission_type,seating_capacity,daily_rate,current_odometer,operational_status) VALUES
(1,1,5,'KA01AB1234','Honda','CB350',2023,'PETROL','MANUAL',2,1200.00,8400.0,'ACTIVE'),
(2,2,5,'KA02CD5678','TVS','Ntorq',2024,'PETROL','CVT',2,700.00,3100.0,'ACTIVE'),
(3,3,5,'KA03EF9012','Maruti Suzuki','Swift',2022,'PETROL','MANUAL',5,2200.00,18500.0,'ACTIVE'),
(4,4,5,'KA04GH3456','Honda','City',2023,'PETROL','AUTOMATIC',5,3500.00,12700.0,'ACTIVE'),
(5,5,5,'KA05JK7890','Hyundai','Creta',2021,'DIESEL','AUTOMATIC',5,4200.00,26300.0,'MAINTENANCE');

-- Tiny placeholder bytes demonstrate BLOB storage; replace with actual image bytes in an application.
INSERT INTO VEHICLE_IMAGE (image_id,vehicle_id,image_data,content_type,image_description,display_order) VALUES
(1,1,X'010203','image/jpeg','Motorcycle front view (placeholder)',1),
(2,3,X'040506','image/jpeg','Hatchback exterior (placeholder)',1);

INSERT INTO BOOKING (booking_id,customer_id,vehicle_id,requested_start_at,requested_end_at,quoted_rate,booking_status) VALUES
(1,1,1,'2026-10-01 09:00:00','2026-10-03 09:00:00',1200.00,'COMPLETED'),
(2,2,3,'2026-10-10 10:00:00','2026-10-12 10:00:00',2200.00,'COMPLETED'),
(3,3,2,'2026-11-05 09:00:00','2026-11-06 09:00:00',700.00,'CONFIRMED'),
(4,4,4,'2026-11-12 08:00:00','2026-11-14 08:00:00',3500.00,'PENDING');

INSERT INTO PICKUP_RECORD (pickup_id,booking_id,actual_pickup_at,odometer,fuel_or_charge_level,condition_notes) VALUES
(1,1,'2026-10-01 09:10:00',8250.0,'Full tank','No visible damage'),
(2,2,'2026-10-10 10:05:00',18100.0,'Full tank','Minor scratch on rear bumper');

INSERT INTO RETURN_RECORD (return_id,booking_id,actual_return_at,odometer,fuel_or_charge_level,condition_notes,late_fee) VALUES
(1,1,'2026-10-03 08:55:00',8430.0,'Full tank','Returned in good condition',0.00),
(2,2,'2026-10-12 11:20:00',18410.0,'Three-quarter tank','Returned late',300.00);

INSERT INTO VEHICLE_INSPECTION (inspection_id,booking_id,inspection_stage,inspected_at,condition_notes,damage_found) VALUES
(1,1,'PICKUP','2026-10-01 09:05:00','No visible damage',FALSE),
(2,1,'RETURN','2026-10-03 09:00:00','No new damage observed',FALSE),
(3,2,'PICKUP','2026-10-10 10:00:00','Pre-existing minor bumper scratch documented',TRUE),
(4,2,'RETURN','2026-10-12 11:25:00','No additional damage',FALSE);

INSERT INTO DAMAGE_REPORT (damage_id,inspection_id,description,estimated_cost,final_cost,resolution_status) VALUES
(1,3,'Pre-existing minor scratch on rear bumper',0.00,0.00,'RESOLVED');

INSERT INTO PAYMENT_TRANSACTION (payment_id,booking_id,transaction_type,amount,payment_status,recorded_at,provider_reference) VALUES
(1,1,'RENTAL_CHARGE',2400.00,'SUCCEEDED','2026-10-01 08:30:00','DEMO-PAY-0001'),
(2,1,'DEPOSIT',3000.00,'SUCCEEDED','2026-10-01 08:31:00','DEMO-PAY-0002'),
(3,1,'REFUND',3000.00,'SUCCEEDED','2026-10-03 10:00:00','DEMO-PAY-0003'),
(4,2,'RENTAL_CHARGE',4400.00,'SUCCEEDED','2026-10-10 09:30:00','DEMO-PAY-0004'),
(5,2,'DEPOSIT',5000.00,'SUCCEEDED','2026-10-10 09:31:00','DEMO-PAY-0005'),
(6,2,'LATE_FEE',300.00,'SUCCEEDED','2026-10-12 11:30:00','DEMO-PAY-0006'),
(7,2,'REFUND',5000.00,'SUCCEEDED','2026-10-12 12:00:00','DEMO-PAY-0007'),
(8,3,'RENTAL_CHARGE',700.00,'PENDING','2026-10-24 09:00:00','DEMO-PAY-0008');

INSERT INTO MAINTENANCE_RECORD (maintenance_id,vehicle_id,start_at,end_at,maintenance_status,description,cost) VALUES
(1,5,'2026-10-20 09:00:00','2026-10-27 18:00:00','IN_PROGRESS','Scheduled service and brake inspection',6500.00),
(2,1,'2026-09-15 09:00:00','2026-09-15 13:00:00','COMPLETED','Routine oil change',1800.00);

-- Starter join query: bookings with customer and vehicle details.
SELECT b.booking_id,c.full_name,v.registration_number,v.make,v.model,
       b.requested_start_at,b.requested_end_at,b.booking_status
FROM BOOKING b
JOIN CUSTOMER c ON c.customer_id=b.customer_id
JOIN VEHICLE v ON v.vehicle_id=b.vehicle_id
ORDER BY b.booking_id;
