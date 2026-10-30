# Roam Vehicle Rental Platform

Academic DBMS project for browsing and renting motorcycles, scooters, and cars. MySQL is the source of truth for accounts, vehicle listings and images, bookings, rental inspections, damage reports, maintenance, and payment ledger entries.

## Features

- Public vehicle browsing and availability search.
- Customer signup/sign-in, booking requests, booking history, and cancellation of pending requests.
- Staff-only vehicle management, booking approval/rejection, pickup/return records, and ledger entry management.
- One `VEHICLE` relation for bikes and cars, with one-to-many `VEHICLE_IMAGE` rows.
- SQL reports in `db/queries/` for availability, revenue, utilization, fleet popularity, and maintenance costs.

## Requirements

- MySQL 8.0+
- Node.js 20 or later
- npm

## Database setup

Create or select the existing database `vehicle_rental`. From the project root, connect through the MySQL CLI:

```bash
mysql -u YOUR_MYSQL_USERNAME -p vehicle_rental
```

At the `mysql>` prompt:

```sql
SOURCE db/schema/001_create_tables.sql;
SOURCE db/seed/001_sample_data.sql;
```

**The schema script drops and recreates every project table. Running it deletes the current project data.** Run the seed file only after the schema completes. More query examples are in `db/queries/README.md`.

## Start the app

In `backend/`, copy `.env.example` to `.env`, set the MySQL connection values, and set `AUTH_TOKEN_SECRET` to a random string of at least 32 characters. Do not commit `.env`.

```bash
npm install
npm run dev
```

In a second terminal, from `frontend/`:

```bash
npm install
npm run dev
```

The backend defaults to `http://localhost:3000`; the Vite frontend reads `VITE_API_BASE_URL` from `frontend/.env` and defaults to that backend address. Check `http://localhost:3000/health` for database connectivity.

## Demo accounts

The seed data gives every sample account the password `RoamDemo123!`.

| Role | Username | Password |
|---|---|---|
| Customer | `aarav` | `RoamDemo123!` |
| Customer | `diya` | `RoamDemo123!` |
| Customer | `kabir` | `RoamDemo123!` |
| Customer | `mira` | `RoamDemo123!` |
| Staff | `fleetadmin` | `RoamDemo123!` |

Public signup always creates a customer. Staff accounts are provisioned by an administrator and are not created by public signup. The frontend clears the saved login when the page is loaded again, so users sign in for each new page session.

## Manual acceptance checks

1. Signed out: browse the fleet and search dates; booking submission requires a customer account.
2. Customer: sign up or sign in, submit a booking, view its status, and cancel a pending booking.
3. Staff: sign in, add/edit a vehicle and upload an image, confirm/reject a booking, record pickup and return, and add/view ledger entries.
4. Security: customer tokens receive `403` from staff endpoints; unauthenticated requests receive `401`.
5. Database: inspect `BOOKING`, `PICKUP_RECORD`, `RETURN_RECORD`, `VEHICLE_INSPECTION`, `DAMAGE_REPORT`, `PAYMENT_TRANSACTION`, `VEHICLE`, and `VEHICLE_IMAGE` to confirm writes.

## Backend organization

`backend/src/routes/` exposes HTTP endpoints. Controllers coordinate requests, validators check input, services hold application rules, repositories contain shared data-access operations, and middleware performs authentication and role checks. Some booking approval, rental lifecycle, and payment SQL remains in their route handlers as a current project simplification.

## Demo scope and limitations

- Payments are ledger entries only; there is no payment gateway or real charge/refund.
- Vehicle images are stored in the `VEHICLE_IMAGE.image_data` BLOB column and limited to 4 MB per upload.
- Demo credentials and seed data are fictional and must not be used for production.
- The app has no password reset, email verification, or production deployment configuration.
