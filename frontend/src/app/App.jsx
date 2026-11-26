import { useEffect, useMemo, useState } from 'react';
import ManageBookings from '../components/ManageBookings.jsx';
import ManageRentals from '../components/ManageRentals.jsx';
import ManagePayments from '../components/ManagePayments.jsx';
import ManageVehicles from '../components/ManageVehicles.jsx';
import ManageMaintenance from '../components/ManageMaintenance.jsx';
import ManageInspectionHistory from '../components/ManageInspectionHistory.jsx';
import AuthPage from '../pages/AuthPage.jsx';
import { API_BASE_URL, apiRequest, clearSession, getSavedSession } from '../services/api.js';

const dateValue = (offsetDays = 1) => {
  const d = new Date(Date.now() + offsetDays * 86400000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const displayDateTime = (value) => new Date(String(value).replace(' ', 'T')).toLocaleString();

export default function App() {
  const [vehicles, setVehicles] = useState([]);
  const [available, setAvailable] = useState(null);
  const [start, setStart] = useState(dateValue(1));
  const [end, setEnd] = useState(dateValue(2));
  const [session, setSession] = useState(() => getSavedSession());
  const [bookingHistory, setBookingHistory] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [bookingConflict, setBookingConflict] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    const onSessionExpired = () => {
      setSession(null);
      setMessage('Your session expired. Please sign in again.');
    };
    window.addEventListener('roam:session-expired', onSessionExpired);
    return () => window.removeEventListener('roam:session-expired', onSessionExpired);
  }, []);

  useEffect(() => {
    apiRequest('/api/vehicles')
      .then(setVehicles)
      .catch(e => setError(`${e.message} Check that the backend and MySQL are running.`))
      .finally(() => setLoading(false));
  }, []);

  const account = session?.account;
  const isStaff = account && ['STAFF', 'ADMIN'].includes(account.role);
  const shownVehicles = useMemo(() => available ?? vehicles, [available, vehicles]);

  async function searchAvailability(event) {
    event.preventDefault(); setMessage(''); setError('');
    try {
      const params = new URLSearchParams({ start: start.replace('T', ' '), end: end.replace('T', ' ') });
      setAvailable(await apiRequest(`/api/vehicles/available?${params}`));
    } catch (err) { setError(err.message); }
  }

  async function refreshModalAvailability() {
    setMessage(''); setError('');
    try {
      const params = new URLSearchParams({ start: start.replace('T', ' '), end: end.replace('T', ' ') });
      const results = await apiRequest(`/api/vehicles/available?${params}`);
      setAvailable(results);
      if (results.some(vehicle => vehicle.vehicle_id === selectedVehicle?.vehicle_id)) {
        setBookingConflict(null);
      }
    } catch (err) { setError(err.message); }
  }

  async function submitBooking(event) {
    event.preventDefault(); setMessage(''); setError(''); setBookingConflict(null);
    try {
      const body = await apiRequest('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({ vehicle_id: selectedVehicle.vehicle_id, start, end })
      });
      setMessage(`Request submitted. Booking #${body.booking_id} is ${body.booking_status}.`);
      setSelectedVehicle(null);
      setBookingHistory(null);
    } catch (err) {
      if (err.status === 409 && err.details?.conflict_period) {
        setBookingConflict({ message: err.message, period: err.details.conflict_period });
        try {
          const params = new URLSearchParams({ start: start.replace('T', ' '), end: end.replace('T', ' ') });
          setAvailable(await apiRequest(`/api/vehicles/available?${params}`));
        } catch { /* Keep the conflict details visible if refreshing availability fails. */ }
      } else setError(err.message);
    }
  }

  async function loadBookingHistory() {
    setHistoryError('');
    try { setBookingHistory(await apiRequest('/api/bookings')); }
    catch (err) { setHistoryError(err.message); }
  }

  async function cancelCustomerBooking(bookingId) {
    if (!window.confirm(`Cancel pending booking #${bookingId}?`)) return;
    setCancellingId(bookingId); setHistoryError(''); setMessage('');
    try {
      await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'PATCH' });
      setMessage(`Booking #${bookingId} was cancelled.`);
      await loadBookingHistory();
    } catch (err) { setHistoryError(err.message); }
    finally { setCancellingId(null); }
  }

  function onAuthenticated(newSession) {
    setSession(newSession);
    setBookingHistory(null);
    setHistoryError('');
    setMessage(`Signed in as ${newSession.account.username}.`);
  }

  function signOut() {
    clearSession();
    setSession(null);
    setBookingHistory(null);
    setMessage('You have signed out.');
  }

  function requestVehicle(vehicle) {
    if (!account) {
      setMessage('Sign in or create a customer account before requesting a vehicle.');
      document.getElementById('account-access')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (account.role !== 'CUSTOMER') {
      setMessage('Staff accounts cannot submit customer booking requests.');
      return;
    }
    setBookingConflict(null);
    setSelectedVehicle(vehicle);
  }

  return <main className="page-shell">
    <header className="topbar">
      <a className="brand" href="#top"><span className="brand-mark">R</span> roam<span className="brand-dot">.</span></a>
      <span className="top-note">A little more freedom, on four wheels or two.</span>
      <nav className="nav-actions">
        <a className="nav-link" href="#vehicles">Explore vehicles <span>↘</span></a>
        {account?.role === 'CUSTOMER' && <a className="nav-link" href="#my-bookings">My bookings <span>↘</span></a>}
        {isStaff && <a className="nav-link" href="#staff-dashboard">Staff dashboard <span>↘</span></a>}
        {account ? <button className="nav-link nav-button" onClick={signOut}>Sign out · {account.username}</button> : <a className="nav-link" href="#account-access">Sign in / Sign up <span>↘</span></a>}
      </nav>
    </header>

    <section className="hero" id="top">
      <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-line"/> YOUR NEXT GETAWAY STARTS HERE</p><h1>Find your<br/><em>way out.</em></h1><p className="hero-text">A bike for the backroads. A car for the long way around. Pick your dates and we’ll find what’s ready.</p><div className="hero-foot"><span className="hero-index">01 — 05</span><span className="hero-caption">TWO WHEELS. FOUR WHEELS. YOUR CALL.</span></div></div>
      <div className="hero-art"><div className="sun"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="art-label label-top">OUT THERE<br/>IS CLOSER<br/>THAN YOU THINK</div><div className="art-label label-bottom">GO AT YOUR<br/>OWN PACE <b>↗</b></div><div className="art-circle">R</div><div className="art-road"/><div className="art-stamp">EST.<br/><b>2025</b></div></div>
    </section>

    <section className="search-panel"><div className="search-title"><span className="step">01</span><div><p className="eyebrow">PLAN YOUR RIDE</p><h2>When are you heading out?</h2></div></div><form className="search-form" onSubmit={searchAvailability}><label>Pick-up date &amp; time<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} required /></label><span className="date-arrow">→</span><label>Return date &amp; time<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} required /></label><button className="button button-dark" type="submit">Find a ride <span>↗</span></button></form></section>
    {message && <p className="notice success">{message}</p>}{error && <p className="notice error">{error}</p>}

    <section className="vehicles-section" id="vehicles"><div className="section-head"><div><p className="eyebrow">THE FLEET</p><h2>{available ? 'Ready for your dates.' : 'Pick your kind of road.'}</h2></div><span className="vehicle-count">{shownVehicles.length.toString().padStart(2,'0')} VEHICLES</span></div>
      {loading ? <p className="empty-state">Loading the fleet…</p> : <div className="vehicle-grid">{shownVehicles.map((v,i)=><article className="vehicle-card" key={v.vehicle_id}><div className={`vehicle-visual visual-${i%4}`}>{v.primary_image_id && <img className="vehicle-photo" src={`${API_BASE_URL}/api/vehicles/${v.vehicle_id}/images/${v.primary_image_id}`} alt={`${v.make} ${v.model}`} onError={event => event.currentTarget.remove()} />}<span className="vehicle-category">{v.category_name}</span><span className="vehicle-number">0{v.vehicle_id}</span><span className={`vehicle-status-label status-${v.operational_status.toLowerCase()}`}>{v.operational_status}</span><div className="vehicle-shape"><span>{v.make}</span><b>{v.model}</b></div><span className="visual-wheel wheel-a"/><span className="visual-wheel wheel-b"/></div><div className="vehicle-info"><div><h3>{v.make} {v.model}</h3><p>{v.manufacturing_year} · {v.transmission_type || '—'} · {v.fuel_type}</p></div><div className="price"><strong>₹{Number(v.daily_rate).toLocaleString('en-IN')}</strong><small>/ day</small></div></div><button className="button button-light" disabled={v.operational_status !== 'ACTIVE'} onClick={()=>requestVehicle(v)}>{v.operational_status === 'ACTIVE' ? <>Request this ride <span>↗</span></> : 'Currently unavailable'}</button></article>)}</div>}
      {!loading && shownVehicles.length===0 && <p className="empty-state">No vehicles match those dates. Try another time.</p>}
    </section>

    {account?.role === 'CUSTOMER' && <section className="history-section" id="my-bookings">
      <div className="section-head"><div><p className="eyebrow">YOUR ACCOUNT</p><h2>Booking history</h2></div><button className="button button-light refresh-button" onClick={loadBookingHistory}>Load my bookings</button></div>
      {historyError && <p className="notice error">{historyError}</p>}
      {bookingHistory && (bookingHistory.length ? <div className="history-list">{bookingHistory.map(b=><article className="history-row" key={b.booking_id}><div className="history-vehicle"><span className="history-id">#{b.booking_id}</span><div><strong>{b.make} {b.model}</strong><small>{b.category_name}</small></div></div><div className="history-dates"><span>{b.requested_start_at}</span><span>→</span><span>{b.requested_end_at}</span></div><strong className="history-price">₹{Number(b.quoted_rate).toLocaleString('en-IN')} / day</strong><div className="history-row-actions"><span className={`status status-${b.booking_status.toLowerCase()}`}>{b.booking_status}</span>{b.booking_status === 'PENDING' && <button className="button button-light cancel-booking" disabled={cancellingId === b.booking_id} onClick={() => cancelCustomerBooking(b.booking_id)}>{cancellingId === b.booking_id ? 'Cancelling…' : 'Cancel'}</button>}</div></article>)}</div> : bookingHistory && <p className="empty-state">You have no bookings yet.</p>)}
    </section>}

    {!account && <AuthPage onAuthenticated={onAuthenticated} />}
    {isStaff && <section id="staff-dashboard" className="staff-dashboard"><div className="section-head"><div><p className="eyebrow">{account.role === 'ADMIN' ? 'ADMIN AREA · AUTHENTICATED' : 'STAFF AREA · AUTHENTICATED'}</p><h2>Fleet operations</h2></div><span className="vehicle-count">SIGNED IN AS {account.username.toUpperCase()}</span></div><ManageVehicles isAdmin={account.role === 'ADMIN'} /><ManageBookings /><ManageRentals /><ManageInspectionHistory /><ManageMaintenance /><ManagePayments /></section>}

    <footer><a className="brand" href="#top"><span className="brand-mark">R</span> roam<span className="brand-dot">.</span></a><span>MADE FOR THE LONG WAY ROUND.</span><span>VEHICLE RENTALS · 2026</span></footer>
    {selectedVehicle && <div className="modal-backdrop" onClick={()=>setSelectedVehicle(null)}><section className="booking-modal" onClick={e=>e.stopPropagation()}><button className="close-button" onClick={()=>setSelectedVehicle(null)} aria-label="Close">×</button><p className="eyebrow">BOOKING REQUEST</p><h2>{selectedVehicle.make} {selectedVehicle.model}</h2><p className="modal-sub">₹{Number(selectedVehicle.daily_rate).toLocaleString('en-IN')} per day · request will be saved as pending</p><p className="signed-in-note">Requesting as {account?.username}</p>{bookingConflict && <div className="notice error booking-conflict" role="alert"><strong>{bookingConflict.message}</strong><span>Unavailable from {displayDateTime(bookingConflict.period.start)} to {bookingConflict.period.end ? displayDateTime(bookingConflict.period.end) : 'until maintenance is completed'}.</span><span>Change your dates, then check availability or send the request again.</span></div>}<form onSubmit={submitBooking}><label>Pick-up<input type="datetime-local" value={start} onChange={e=>{setStart(e.target.value);setBookingConflict(null);}} required/></label><label>Return<input type="datetime-local" value={end} onChange={e=>{setEnd(e.target.value);setBookingConflict(null);}} required/></label><button className="button button-dark" type="submit">Send request <span>↗</span></button><button className="button button-light" type="button" onClick={refreshModalAvailability}>Check availability for these dates</button></form></section></div>}
  </main>;
}
