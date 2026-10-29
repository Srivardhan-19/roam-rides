import { useEffect, useMemo, useState } from 'react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const dateValue = (offsetDays = 1) => {
  const d = new Date(Date.now() + offsetDays * 86400000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function App() {
  const [vehicles, setVehicles] = useState([]);
  const [available, setAvailable] = useState(null);
  const [start, setStart] = useState(dateValue(1));
  const [end, setEnd] = useState(dateValue(2));
  const [customerId, setCustomerId] = useState('1');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API}/api/vehicles`)
      .then(async (r) => { if (!r.ok) throw new Error('Could not load vehicles'); return r.json(); })
      .then(setVehicles)
      .catch((e) => setError(`${e.message}. Check that the backend and MySQL are running.`))
      .finally(() => setLoading(false));
  }, []);

  const shownVehicles = useMemo(() => available ?? vehicles, [available, vehicles]);

  async function searchAvailability(e) {
    e.preventDefault(); setMessage(''); setError('');
    try {
      const params = new URLSearchParams({ start: start.replace('T', ' '), end: end.replace('T', ' ') });
      const r = await fetch(`${API}/api/vehicles/available?${params}`);
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || 'Availability search failed');
      setAvailable(body);
    } catch (e) { setError(e.message); }
  }

  async function submitBooking(e) {
    e.preventDefault(); setMessage(''); setError('');
    try {
      const r = await fetch(`${API}/api/bookings`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer_id: Number(customerId), vehicle_id: selectedVehicle.vehicle_id, start, end })
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || 'Booking request failed');
      setMessage(`Request submitted. Booking #${body.booking_id} is ${body.booking_status}.`);
      setSelectedVehicle(null);
    } catch (e) { setError(e.message); }
  }

  return <main className="page-shell">
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">R</span> roam<span className="brand-dot">.</span></a><span className="top-note">A little more freedom, on four wheels or two.</span><a className="nav-link" href="#vehicles">Explore vehicles <span>↘</span></a></header>
    <section className="hero" id="top">
      <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-line"/> YOUR NEXT GETAWAY STARTS HERE</p><h1>Find your<br/><em>way out.</em></h1><p className="hero-text">A bike for the backroads. A car for the long way around. Pick your dates and we’ll find what’s ready.</p><div className="hero-foot"><span className="hero-index">01 — 05</span><span className="hero-caption">TWO WHEELS. FOUR WHEELS. YOUR CALL.</span></div></div>
      <div className="hero-art"><div className="sun"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="art-label label-top">OUT THERE<br/>IS CLOSER<br/>THAN YOU THINK</div><div className="art-label label-bottom">GO AT YOUR<br/>OWN PACE <b>↗</b></div><div className="art-circle">R</div><div className="art-road"/><div className="art-stamp">EST.<br/><b>2025</b></div></div>
    </section>
    <section className="search-panel"><div className="search-title"><span className="step">01</span><div><p className="eyebrow">PLAN YOUR RIDE</p><h2>When are you heading out?</h2></div></div><form className="search-form" onSubmit={searchAvailability}><label>Pick-up date & time<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} required /></label><span className="date-arrow">→</span><label>Return date & time<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} required /></label><button className="button button-dark" type="submit">Find a ride <span>↗</span></button></form></section>
    {message && <p className="notice success">{message}</p>}{error && <p className="notice error">{error}</p>}
    <section className="vehicles-section" id="vehicles"><div className="section-head"><div><p className="eyebrow">THE FLEET</p><h2>{available ? 'Ready for your dates.' : 'Pick your kind of road.'}</h2></div><span className="vehicle-count">{shownVehicles.length.toString().padStart(2,'0')} VEHICLES</span></div>
      {loading ? <p className="empty-state">Loading the fleet…</p> : <div className="vehicle-grid">{shownVehicles.map((v,i)=><article className="vehicle-card" key={v.vehicle_id}><div className={`vehicle-visual visual-${i%4}`}><span className="vehicle-category">{v.category_name}</span><span className="vehicle-number">0{v.vehicle_id}</span><div className="vehicle-shape"><span>{v.make}</span><b>{v.model}</b></div><span className="visual-wheel wheel-a"/><span className="visual-wheel wheel-b"/></div><div className="vehicle-info"><div><h3>{v.make} {v.model}</h3><p>{v.manufacturing_year} · {v.transmission_type || '—'} · {v.fuel_type}</p></div><div className="price"><strong>₹{Number(v.daily_rate).toLocaleString('en-IN')}</strong><small>/ day</small></div></div><button className="button button-light" onClick={()=>setSelectedVehicle(v)}>Request this ride <span>↗</span></button></article>)}</div>}
      {!loading && shownVehicles.length===0 && <p className="empty-state">No vehicles match those dates. Try another time.</p>}
    </section>
    <footer><a className="brand" href="#top"><span className="brand-mark">R</span> roam<span className="brand-dot">.</span></a><span>MADE FOR THE LONG WAY ROUND.</span><span>VEHICLE RENTALS · 2026</span></footer>
    {selectedVehicle && <div className="modal-backdrop" onClick={()=>setSelectedVehicle(null)}><section className="booking-modal" onClick={e=>e.stopPropagation()}><button className="close-button" onClick={()=>setSelectedVehicle(null)} aria-label="Close">×</button><p className="eyebrow">BOOKING REQUEST</p><h2>{selectedVehicle.make} {selectedVehicle.model}</h2><p className="modal-sub">₹{Number(selectedVehicle.daily_rate).toLocaleString('en-IN')} per day · request will be saved as pending</p><form onSubmit={submitBooking}><label>Customer ID<input type="number" min="1" value={customerId} onChange={e=>setCustomerId(e.target.value)} required/><small>Use a customer ID already in your database (sample IDs: 1–4).</small></label><label>Pick-up<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} required/></label><label>Return<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} required/></label><button className="button button-dark" type="submit">Send request <span>↗</span></button></form></section></div>}
  </main>;
}
