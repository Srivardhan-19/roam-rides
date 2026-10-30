import { cancelPendingBooking } from '../repositories/bookings_repository.js';

export async function cancelCustomerBooking(bookingId, customerId) {
  return cancelPendingBooking(bookingId, customerId);
}
