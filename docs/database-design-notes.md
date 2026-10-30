# Database design notes

## ER model

```mermaid
erDiagram
    USER_ACCOUNT ||--o| CUSTOMER : "customer profile"
    USER_ACCOUNT ||--o| STAFF : "staff profile"
    CUSTOMER ||--o{ BOOKING : places
    STAFF ||--o{ VEHICLE : lists
    VEHICLE_CATEGORY ||--o{ VEHICLE : classifies
    VEHICLE ||--o{ VEHICLE_IMAGE : has
    VEHICLE ||--o{ BOOKING : requested_for
    BOOKING ||--o| PICKUP_RECORD : has
    BOOKING ||--o| RETURN_RECORD : has
    BOOKING ||--o{ VEHICLE_INSPECTION : inspected_at
    VEHICLE_INSPECTION ||--o{ DAMAGE_REPORT : records
    BOOKING ||--o{ PAYMENT_TRANSACTION : ledger
    VEHICLE ||--o{ MAINTENANCE_RECORD : maintained_by
```

`USER_ACCOUNT` holds shared authentication attributes. `CUSTOMER` and `STAFF` hold role-specific profiles, using the account ID as both primary key and foreign key. A public signup creates only a customer profile; staff profiles are provisioned administratively. The backend enforces the role/profile pairing when creating these rows.

## Relationship and constraint notes

- A customer can place many bookings; every booking refers to exactly one customer and one vehicle.
- A staff member can create many vehicle listings; a vehicle listing has one `created_by_staff_id`.
- A vehicle category classifies many vehicles. Categories are data rows, not separate bike/car tables.
- A vehicle can have many image rows. The image bytes live in `VEHICLE_IMAGE`; one ordered image is selected as the card image.
- Pickup and return records are optional one-to-one extensions of a booking, enforced with unique `booking_id` values.
- Inspections attach to bookings; damage reports attach to the inspection where damage was recorded.
- Payment transactions and maintenance records are separate child relations, preserving transaction and service history.
- `RESTRICT` foreign keys preserve historical rentals and ledger rows. Vehicles are retired through `operational_status`, not deleted.
- Booking confirmation and availability use half-open time intervals: overlap exists when `existing_start < requested_end AND existing_end > requested_start`.

## Normalization notes

- **1NF:** attributes are scalar values. Multiple vehicle images, bookings, payments, inspections, and maintenance visits use child rows rather than repeated columns or delimited lists.
- **2NF:** tables use single-column primary keys (or the account/profile shared key), so non-key attributes depend on the whole key.
- **3NF:** category descriptions are held in `VEHICLE_CATEGORY`, credentials in `USER_ACCOUNT`, profile details in `CUSTOMER`/`STAFF`, and lifecycle/ledger details in their own relations. Booking rows retain `quoted_rate` as a historical snapshot of the daily rate at request time.
- BLOB image bytes are stored separately from vehicle attributes so fleet queries do not carry image payloads.

## DBMS concepts demonstrated

- Primary/foreign keys, unique constraints, `CHECK` constraints, and ENUM domains.
- Indexes for category/status browsing, booking period overlap checks, customer history, maintenance periods, and payment history.
- Joins for customer/vehicle history and grouped reports.
- `NOT EXISTS` for availability checks.
- Transactions and row locks for booking confirmation, booking creation, cancellation, pickup/return, and ledger writes.
- Aggregates, conditional aggregation, and a CTE in the report queries.

See `data-dictionary.md` for relation fields and `../db/queries/` for the SQL examples.
