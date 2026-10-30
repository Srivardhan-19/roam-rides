import { cancelCustomerBooking } from '../services/bookings_service.js';
import { parseBookingId } from '../validators/booking_validator.js';

export async function cancelBooking(req, res, next) {
  const bookingId = parseBookingId(req.params.bookingId);
  if (!bookingId) return res.status(400).json({ error: 'Provide a valid booking ID.' });
  try {
    const outcome = await cancelCustomerBooking(bookingId, req.auth.userId);
    if (outcome === 'NOT_FOUND') return res.status(404).json({ error: 'Booking not found for this customer.' });
    if (outcome === 'NOT_PENDING') return res.status(409).json({ error: 'Only pending bookings can be cancelled.' });
    res.json({ booking_id: bookingId, booking_status: 'CANCELLED' });
  } catch (error) { next(error); }
}
