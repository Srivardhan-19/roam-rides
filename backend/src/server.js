import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './config/database.js';
import vehicleRoutes from './routes/vehicles_routes.js';
import bookingRoutes from './routes/bookings_routes.js';
import rentalLifecycleRoutes from './routes/rental_lifecycle_routes.js';
import paymentRoutes from './routes/payments_routes.js';
import authRoutes from './routes/auth_routes.js';
import maintenanceRoutes from './routes/maintenance_routes.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' }));

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.use('/api/vehicles', vehicleRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/rentals', rentalLifecycleRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/payments', paymentRoutes);

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  res.status(status).json({ error: status === 500 ? 'Internal server error' : error.message });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));

