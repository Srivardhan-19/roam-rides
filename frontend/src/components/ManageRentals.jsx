import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
const blankForm = { odometer: '', fuel_or_charge_level: '', condition_notes: '', damage_description: '', late_fee: '0' };

export default function ManageRentals() {
  const [rentals, setRentals] = useState([]);
  const [forms, setForms] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadRentals = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setRentals(await apiRequest('/api/rentals/confirmed'));
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRentals(); }, [loadRentals]);

  function updateForm(id, key, value) {
    setForms(current => ({ ...current, [id]: { ...blankForm, ...current[id], [key]: value } }));
  }

  async function submitRecord(e, booking, stage) {
    e.preventDefault(); setBusyId(booking.booking_id); setError(''); setNotice('');
    const form = { ...blankForm, ...forms[booking.booking_id] };
    try {
      const body = await apiRequest(`/api/rentals/${booking.booking_id}/${stage}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          odometer: Number(form.odometer),
          fuel_or_charge_level: form.fuel_or_charge_level,
          condition_notes: form.condition_notes,
          damage_description: form.damage_description,
          late_fee: Number(form.late_fee || 0)
        })
      });
      setNotice(`Booking #${booking.booking_id}: ${body.message}`);
      setForms(current => ({ ...current, [booking.booking_id]: blankForm }));
      await loadRentals();
    } catch (err) { setError(err.message); }
    finally { setBusyId(null); }
  }

  return (
    <section className="staff-section rental-operations" id="rental-operations">
      <div className="section-head">
        <div><p className="eyebrow">STAFF AREA · AUTHENTICATED</p><h2>Pickup & return</h2></div>
        <button className="button button-light refresh-button" onClick={loadRentals} disabled={loading}>Refresh</button>
      </div>
      <p className="staff-note">Record the odometer and condition. A return also creates the return inspection and completes the booking.</p>
      {notice && <p className="notice success">{notice}</p>}{error && <p className="notice error">{error}</p>}
      {loading ? <p className="empty-state">Loading confirmed bookings…</p> : rentals.length === 0 ?
        <p className="empty-state">No confirmed bookings to process.</p> :
        <div className="rental-operation-list">{rentals.map(booking => {
          const form = { ...blankForm, ...forms[booking.booking_id] };
          const stage = booking.pickup_id ? 'return' : 'pickup';
          return <article className="rental-operation" key={booking.booking_id}>
            <div className="rental-operation-heading">
              <div><span className="history-id">#{booking.booking_id}</span><strong>{booking.full_name} · {booking.make} {booking.model}</strong></div>
              <span className={`status ${booking.pickup_id ? 'status-confirmed' : 'status-pending'}`}>{booking.pickup_id ? 'AWAITING RETURN' : 'AWAITING PICKUP'}</span>
            </div>
            <form className="rental-record-form" onSubmit={e => submitRecord(e, booking, stage)}>
              <label>Odometer<input type="number" min="0" step="0.1" value={form.odometer} onChange={e=>updateForm(booking.booking_id,'odometer',e.target.value)} required /></label>
              <label>Fuel / charge level<input value={form.fuel_or_charge_level} onChange={e=>updateForm(booking.booking_id,'fuel_or_charge_level',e.target.value)} placeholder="e.g. Full tank" /></label>
              {stage === 'return' && <label>Late fee<input type="number" min="0" step="0.01" value={form.late_fee} onChange={e=>updateForm(booking.booking_id,'late_fee',e.target.value)} /></label>}
              <label className="wide-field">Condition notes<input value={form.condition_notes} onChange={e=>updateForm(booking.booking_id,'condition_notes',e.target.value)} required placeholder="Describe the vehicle condition" /></label>
              <label className="wide-field">Damage found (optional)<input value={form.damage_description} onChange={e=>updateForm(booking.booking_id,'damage_description',e.target.value)} placeholder="Describe damage, if any" /></label>
              <button className="button button-dark" type="submit" disabled={busyId === booking.booking_id}>{busyId === booking.booking_id ? 'Saving…' : stage === 'pickup' ? 'Record pickup' : 'Record return'}</button>
            </form>
          </article>;
        })}</div>}
    </section>
  );
}
