import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './config/database.js';
import vehicleRoutes from './routes/vehicles_routes.js';
import bookingRoutes from './routes/bookings_routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});