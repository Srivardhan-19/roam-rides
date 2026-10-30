# Data dictionary

The SQL schema in `db/schema/001_create_tables.sql` is authoritative for exact MySQL types, defaults, ENUM values, constraints, and index names.

| Relation | Primary key | Foreign keys | Purpose and important attributes |
|---|---|---|---|
| `USER_ACCOUNT` | `user_id` | — | Login identity: unique `username`, unique `email`, `password_hash`, `role`, `account_status`, `created_at`. |
| `CUSTOMER` | `customer_id` | `customer_id` → `USER_ACCOUNT.user_id` | Customer profile: `full_name`, `phone`, `address`. The key is shared with its account. |
| `STAFF` | `staff_id` | `staff_id` → `USER_ACCOUNT.user_id` | Staff profile: `full_name`, `staff_title`. The key is shared with its account. |
| `VEHICLE_CATEGORY` | `category_id` | — | Lookup: unique `category_name`, `vehicle_class`, `description`. |
| `VEHICLE` | `vehicle_id` | `category_id` → `VEHICLE_CATEGORY.category_id`; `created_by_staff_id` → `STAFF.staff_id` | Vehicle attributes: registration, make/model/year, fuel/transmission, seats, daily rate, odometer, operational status. Bikes and cars share this relation. |
| `VEHICLE_IMAGE` | `image_id` | `vehicle_id` → `VEHICLE.vehicle_id` | One image per row: `image_data` BLOB, `content_type`, `image_description`, `display_order`, `uploaded_at`. `(vehicle_id, display_order)` is unique. |
| `BOOKING` | `booking_id` | `customer_id` → `CUSTOMER.customer_id`; `vehicle_id` → `VEHICLE.vehicle_id` | Requested date interval, rate snapshot, lifecycle status, and creation timestamp. End time must be after start. |
| `PICKUP_RECORD` | `pickup_id` | unique `booking_id` → `BOOKING.booking_id` | Actual pickup time, odometer, fuel/charge level, and condition notes. |
| `RETURN_RECORD` | `return_id` | unique `booking_id` → `BOOKING.booking_id` | Actual return time, odometer, fuel/charge level, condition notes, and late fee. |
| `VEHICLE_INSPECTION` | `inspection_id` | `booking_id` → `BOOKING.booking_id` | Pickup/return inspection stage, time, condition notes, and damage flag. |
| `DAMAGE_REPORT` | `damage_id` | `inspection_id` → `VEHICLE_INSPECTION.inspection_id` | Damage description, estimated/final cost, and resolution status. |
| `PAYMENT_TRANSACTION` | `payment_id` | `booking_id` → `BOOKING.booking_id` | Append-only style ledger entry: type, amount, status, recorded time, and optional unique provider reference. No real payment processing is connected. |
| `MAINTENANCE_RECORD` | `maintenance_id` | `vehicle_id` → `VEHICLE.vehicle_id` | Maintenance interval, status, description, and optional cost. |

## Important domain values

- Account roles: `CUSTOMER`, `STAFF`.
- Booking statuses: `PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED`.
- Vehicle operational statuses: `ACTIVE`, `UNAVAILABLE`, `MAINTENANCE`, `RETIRED`.
- Payment types: `RENTAL_CHARGE`, `DEPOSIT`, `REFUND`, `DAMAGE_CHARGE`, `LATE_FEE`.
- Inspection stages: `PICKUP`, `RETURN`.
