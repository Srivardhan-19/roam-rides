import { Router } from 'express';
import { pool } from '../config/database.js';
import { authenticate, requireRole } from '../middleware/auth_middleware.js';

const router = Router();
router.use(authenticate, requireRole('STAFF'));
const transactionTypes = ['RENTAL_CHARGE', 'DEPOSIT', 'REFUND', 'DAMAGE_CHARGE', 'LATE_FEE'];
const paymentStatuses = ['PENDING', 'SUCCEEDED', 'FAILED', 'VOIDED'];

// GET /api/payments/:bookingId: list the financial ledger for a booking.
router.get('/:bookingId', async (req, res, next) => {
  const bookingId = Number(req.params.bookingId);
  if (!Number.isInteger(bookingId) || bookingId < 1) {
    return res.status(400).json({ error: 'Provide a valid booking ID.' });
  }
  try {
    const [rows] = await pool.execute(
      `SELECT payment_id, booking_id, transaction_type, amount,
              payment_status, recorded_at, provider_reference
       FROM PAYMENT_TRANSACTION
       WHERE booking_id = ?
       ORDER BY recorded_at, payment_id`,
      [bookingId]
    );
    res.json(rows);
  } catch (error) { next(error); }
});

// POST /api/payments records a transaction; it does not charge a real payment method.
router.post('/', async (req, res, next) => {
  const bookingId = Number(req.body.booking_id);
  const amount = Number(req.body.amount);
  const { transaction_type } = req.body;
  const paymentStatus = req.body.payment_status || 'SUCCEEDED';
  const providerReference = req.body.provider_reference || null;

  if (!Number.isInteger(bookingId) || bookingId < 1 || !Number.isFinite(amount) || amount <= 0 ||
      !transactionTypes.includes(transaction_type) || !paymentStatuses.includes(paymentStatus)) {
    return res.status(400).json({ error: 'Provide a valid booking ID, positive amount, transaction type, and payment status.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [bookings] = await connection.execute(
      'SELECT booking_id FROM BOOKING WHERE booking_id = ? FOR UPDATE', [bookingId]
    );
    if (!bookings.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const [result] = await connection.execute(
      `INSERT INTO PAYMENT_TRANSACTION
       (booking_id, transaction_type, amount, payment_status, provider_reference)
       VALUES (?, ?, ?, ?, ?)`,
      [bookingId, transaction_type, amount, paymentStatus, providerReference]
    );
    await connection.commit();
    res.status(201).json({ payment_id: result.insertId, booking_id: bookingId, transaction_type, amount, payment_status: paymentStatus });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That provider reference already exists.' });
    next(error);
  } finally { connection?.release(); }
});

export default router;
