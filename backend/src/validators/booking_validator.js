export function parseBookingId(value) {
  const bookingId = Number(value);
  return Number.isInteger(bookingId) && bookingId > 0 ? bookingId : null;
}
