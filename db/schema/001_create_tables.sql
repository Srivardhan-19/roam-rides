-- Schema: create the vehicle rental database tables.
-- Select your MySQL database/schema before running this file.
-- WARNING: the DROP TABLE statements reset these project tables.

-- Bike and Car Rental Management Platform
-- MySQL 8.0+ | First select your existing database/schema in Workbench or hosting panel.
-- This account lacks CREATE DATABASE permission, so this script does not create/select a schema.
-- WARNING: the DROP TABLE statements below recreate these project tables and erase their current contents.
-- All sample data is fictional.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS DAMAGE_REPORT;
DROP TABLE IF EXISTS PAYMENT_TRANSACTION;
DROP TABLE IF EXISTS VEHICLE_INSPECTION;
DROP TABLE IF EXISTS RETURN_RECORD;
DROP TABLE IF EXISTS PICKUP_RECORD;
DROP TABLE IF EXISTS MAINTENANCE_RECORD;
DROP TABLE IF EXISTS BOOKING;
DROP TABLE IF EXISTS VEHICLE_IMAGE;
DROP TABLE IF EXISTS VEHICLE;
DROP TABLE IF EXISTS VEHICLE_CATEGORY;
DROP TABLE IF EXISTS STAFF;
DROP TABLE IF EXISTS CUSTOMER;
DROP TABLE IF EXISTS USER_ACCOUNT;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE USER_ACCOUNT (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('CUSTOMER','STAFF') NOT NULL DEFAULT 'CUSTOMER',
  account_status ENUM('ACTIVE','SUSPENDED','CLOSED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE CUSTOMER (
  customer_id INT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30),
  address VARCHAR(500),
  CONSTRAINT fk_customer_account FOREIGN KEY (customer_id)
    REFERENCES USER_ACCOUNT(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE STAFF (
  staff_id INT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  staff_title VARCHAR(80) NOT NULL DEFAULT 'Fleet Manager',
  CONSTRAINT fk_staff_account FOREIGN KEY (staff_id)
    REFERENCES USER_ACCOUNT(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE VEHICLE_CATEGORY (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(80) NOT NULL UNIQUE,
  vehicle_class ENUM('TWO_WHEELER','FOUR_WHEELER') NOT NULL,
  description VARCHAR(500)
) ENGINE=InnoDB;

CREATE TABLE VEHICLE (
  vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  created_by_staff_id INT NOT NULL,
  registration_number VARCHAR(30) NOT NULL UNIQUE,
  make VARCHAR(80) NOT NULL,
  model VARCHAR(80) NOT NULL,
  manufacturing_year SMALLINT NOT NULL,
  fuel_type ENUM('PETROL','DIESEL','ELECTRIC','HYBRID','OTHER') NOT NULL,
  transmission_type ENUM('MANUAL','AUTOMATIC','CVT','NOT_APPLICABLE') NOT NULL DEFAULT 'NOT_APPLICABLE',
  seating_capacity SMALLINT,
  daily_rate DECIMAL(10,2) NOT NULL,
  current_odometer DECIMAL(10,1) NOT NULL DEFAULT 0,
  operational_status ENUM('ACTIVE','UNAVAILABLE','MAINTENANCE','RETIRED') NOT NULL DEFAULT 'ACTIVE',
  CONSTRAINT fk_vehicle_category FOREIGN KEY (category_id) REFERENCES VEHICLE_CATEGORY(category_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_vehicle_staff FOREIGN KEY (created_by_staff_id) REFERENCES STAFF(staff_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_vehicle_year CHECK (manufacturing_year BETWEEN 1980 AND 2100),
  CONSTRAINT chk_vehicle_seats CHECK (seating_capacity IS NULL OR seating_capacity > 0),
  CONSTRAINT chk_vehicle_rate CHECK (daily_rate >= 0),
  CONSTRAINT chk_vehicle_odometer CHECK (current_odometer >= 0),
  INDEX idx_vehicle_search (category_id, operational_status)
) ENGINE=InnoDB;

CREATE TABLE VEHICLE_IMAGE (
  image_id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  image_data LONGBLOB NOT NULL,
  content_type VARCHAR(100) NOT NULL,
  image_description VARCHAR(255),
  display_order SMALLINT NOT NULL DEFAULT 1,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vehicle_image_vehicle FOREIGN KEY (vehicle_id)
    REFERENCES VEHICLE(vehicle_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE KEY uq_vehicle_image_order (vehicle_id, display_order)
) ENGINE=InnoDB;

CREATE TABLE BOOKING (
  booking_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  vehicle_id INT NOT NULL,
  requested_start_at DATETIME NOT NULL,
  requested_end_at DATETIME NOT NULL,
  quoted_rate DECIMAL(10,2) NOT NULL,
  booking_status ENUM('PENDING','CONFIRMED','REJECTED','CANCELLED','COMPLETED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(customer_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_booking_vehicle FOREIGN KEY (vehicle_id) REFERENCES VEHICLE(vehicle_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_booking_period CHECK (requested_end_at > requested_start_at),
  CONSTRAINT chk_booking_rate CHECK (quoted_rate >= 0),
  INDEX idx_booking_vehicle_period (vehicle_id, booking_status, requested_start_at, requested_end_at),
  INDEX idx_booking_customer_history (customer_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE PICKUP_RECORD (
  pickup_id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  actual_pickup_at DATETIME NOT NULL,
  odometer DECIMAL(10,1) NOT NULL,
  fuel_or_charge_level VARCHAR(40),
  condition_notes VARCHAR(1000),
  CONSTRAINT fk_pickup_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_pickup_odometer CHECK (odometer >= 0)
) ENGINE=InnoDB;

CREATE TABLE RETURN_RECORD (
  return_id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  actual_return_at DATETIME NOT NULL,
  odometer DECIMAL(10,1) NOT NULL,
  fuel_or_charge_level VARCHAR(40),
  condition_notes VARCHAR(1000),
  late_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  CONSTRAINT fk_return_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_return_odometer CHECK (odometer >= 0),
  CONSTRAINT chk_return_late_fee CHECK (late_fee >= 0)
) ENGINE=InnoDB;

CREATE TABLE VEHICLE_INSPECTION (
  inspection_id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  inspection_stage ENUM('PICKUP','RETURN') NOT NULL,
  inspected_at DATETIME NOT NULL,
  condition_notes VARCHAR(1000) NOT NULL,
  damage_found BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_inspection_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_inspection_booking (booking_id, inspected_at)
) ENGINE=InnoDB;

CREATE TABLE DAMAGE_REPORT (
  damage_id INT AUTO_INCREMENT PRIMARY KEY,
  inspection_id INT NOT NULL,
  description VARCHAR(1000) NOT NULL,
  estimated_cost DECIMAL(10,2),
  final_cost DECIMAL(10,2),
  resolution_status ENUM('OPEN','CHARGED','WAIVED','RESOLVED') NOT NULL DEFAULT 'OPEN',
  CONSTRAINT fk_damage_inspection FOREIGN KEY (inspection_id) REFERENCES VEHICLE_INSPECTION(inspection_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_damage_estimated CHECK (estimated_cost IS NULL OR estimated_cost >= 0),
  CONSTRAINT chk_damage_final CHECK (final_cost IS NULL OR final_cost >= 0)
) ENGINE=InnoDB;

CREATE TABLE PAYMENT_TRANSACTION (
  payment_id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  transaction_type ENUM('RENTAL_CHARGE','DEPOSIT','REFUND','DAMAGE_CHARGE','LATE_FEE') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_status ENUM('PENDING','SUCCEEDED','FAILED','VOIDED') NOT NULL DEFAULT 'PENDING',
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  provider_reference VARCHAR(120) UNIQUE,
  CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES BOOKING(booking_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_payment_amount CHECK (amount >= 0),
  INDEX idx_payment_booking_time (booking_id, recorded_at)
) ENGINE=InnoDB;

CREATE TABLE MAINTENANCE_RECORD (
  maintenance_id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME,
  maintenance_status ENUM('SCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED') NOT NULL,
  description VARCHAR(1000) NOT NULL,
  cost DECIMAL(10,2),
  CONSTRAINT fk_maintenance_vehicle FOREIGN KEY (vehicle_id) REFERENCES VEHICLE(vehicle_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_maintenance_period CHECK (end_at IS NULL OR end_at > start_at),
  CONSTRAINT chk_maintenance_cost CHECK (cost IS NULL OR cost >= 0),
  INDEX idx_maintenance_vehicle_period (vehicle_id, start_at, end_at)
) ENGINE=InnoDB;