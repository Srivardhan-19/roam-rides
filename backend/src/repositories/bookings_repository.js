import { pool } from '../config/database.js';

export async function cancelPendingBooking(bookingId, customerId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT booking_status FROM BOOKING WHERE booking_id = ? AND customer_id = ? FOR UPDATE',
      [bookingId, customerId]
    );
    if (!rows.length) {
      await connection.rollback();
      return 'NOT_FOUND';
    }
    if (rows[0].booking_status !== 'PENDING') {
      await connection.rollback();
      return 'NOT_PENDING';
    }
    await connection.execute(
      `UPDATE BOOKING SET booking_status = 'CANCELLED'
       WHERE booking_id = ? AND customer_id = ?`, [bookingId, customerId]
    );
    await connection.commit();
    return 'CANCELLED';
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}
