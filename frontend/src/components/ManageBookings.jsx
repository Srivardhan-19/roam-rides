import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

export default function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setBookings(await apiRequest('/api/bookings/pending'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPending(); }, [loadPending]);

  async function updateStatus(bookingId, status) {
    setWorkingId(bookingId);
    setNotice('');
    setError('');
    try {
      const body = await apiRequest(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setNotice(`Booking #${bookingId} is now ${body.booking_status}.`);
      await loadPending();
    } catch (err) {
      setError(err.message);
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <section className="staff-section" id="manage-bookings">
      <div className="section-head">
        <div><p className="eyebrow">STAFF AREA · AUTHENTICATED</p><h2>Review requests</h2></div>
        <button className="button button-light refresh-button" onClick={loadPending} disabled={loading}>Refresh</button>
      </div>
      <p className="staff-note">Confirmations recheck vehicle availability before saving the status.</p>
      {notice && <p className="notice success">{notice}</p>}
      {error && <p className="notice error">{error}</p>}
      {loading ? <p className="empty-state">Loading requests…</p> : bookings.length === 0 ?
        <p className="empty-state">No pending booking requests.</p> :
        <div className="staff-bookings">
          {bookings.map((booking) => (
            <article className="staff-booking" key={booking.booking_id}>
              <div className="staff-booking-main">
                <span className="history-id">#{booking.booking_id}</span>
                <div><strong>{booking.full_name}</strong><small>{booking.make} {booking.model} · {booking.category_name}</small></div>
              </div>
              <div className="staff-booking-dates"><span>{booking.requested_start_at}</span><span>to</span><span>{booking.requested_end_at}</span></div>
              <strong className="history-price">₹{Number(booking.quoted_rate).toLocaleString('en-IN')} / day</strong>
              <div className="staff-actions">
                <button className="button button-confirm" disabled={workingId === booking.booking_id} onClick={() => updateStatus(booking.booking_id, 'CONFIRMED')}>Confirm</button>
                <button className="button button-reject" disabled={workingId === booking.booking_id} onClick={() => updateStatus(booking.booking_id, 'REJECTED')}>Reject</button>
              </div>
            </article>
          ))}
        </div>}
    </section>
  );
}
