# Backend

Express API with MySQL access through `mysql2/promise`. Route files use the project naming convention `*_routes.js`.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for the MySQL server.
3. Set `AUTH_TOKEN_SECRET` to a private random value with at least 32 characters. For example, generate one with Node: `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
4. Run `npm install`, then `npm run dev`.
5. Open `GET /health`; success reports `{"status":"ok","database":"connected"}`.

## Main endpoints

| Endpoint | Access | Purpose |
|---|---|---|
| `POST /api/auth/signup` | Public | Creates customer account/profile and returns a bearer token |
| `POST /api/auth/login` | Public | Signs in by username or email |
| `GET /api/vehicles` | Public | Lists vehicle details and primary image IDs |
| `GET /api/vehicles/categories` | Public | Lists categories for the staff vehicle form |
| `GET /api/vehicles/available?start=...&end=...` | Public | Checks active vehicles against pending/confirmed bookings and maintenance |
| `GET /api/vehicles/:vehicleId/images/:imageId` | Public | Returns a stored image |
| `POST /api/vehicles` | Staff | Creates a listing |
| `PATCH /api/vehicles/:vehicleId` | Staff | Updates a listing |
| `POST /api/vehicles/:vehicleId/images` | Staff | Uploads a JPEG/PNG/WebP image as base64 JSON (max 4 MB) |
| `DELETE /api/vehicles/:vehicleId` | Admin | Deletes a vehicle and its images only when no booking or maintenance history exists |
| `POST /api/bookings` | Customer | Transactionally locks the vehicle, checks pending/confirmed overlaps and maintenance, then creates a pending request |
| `GET /api/bookings` | Customer | Returns only the signed-in customer's history |
| `PATCH /api/bookings/:bookingId/cancel` | Customer | Cancels their own pending request |
| `GET /api/bookings/pending` | Staff | Lists requests awaiting a decision |
| `PATCH /api/bookings/:bookingId/status` | Staff | Confirms or rejects a pending request; confirmation locks the vehicle and rechecks conflicts |
| `/api/rentals/*` | Staff | Records pickup, return, inspections, damage, and completion |
| `GET/POST /api/maintenance` | Staff | Lists and schedules vehicle maintenance |
| `PATCH /api/maintenance/:maintenanceId/status` | Staff | Starts, completes, or cancels scheduled maintenance |
| `GET /api/rentals/history` | Staff | Views pickup/return inspections and damage reports |
| `PATCH /api/rentals/damage/:damageId/status` | Staff | Updates damage resolution and costs |
| `/api/payments/*` | Staff | Reads and writes demo ledger entries |

Send authenticated requests with `Authorization: Bearer <token>`. The API checks the account status and role on protected requests. Customer signup cannot choose a staff/admin role. Admins can also perform staff operations.

## Layers

- `routes/`: HTTP paths and access requirements.
- `controllers/`: request/response coordination.
- `validators/`: request input validation.
- `services/`: application operations and password/token functions.
- `repositories/`: database reads/writes and transactions.
- `middleware/`: bearer-token authentication and role checks.
- `config/`: MySQL connection pool.

Authentication, vehicle management, and customer cancellation use these layers. Booking approval, rental lifecycle, and payment routes currently contain their SQL directly.

Never commit `.env`. Do not use the seeded demo password outside local testing.
