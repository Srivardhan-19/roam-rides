import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyForm = { vehicle_id: '', start_at: '', end_at: '', description: '', cost: '' };

export default function ManageMaintenance() {
  const [vehicles, setVehicles] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [fleet, maintenance] = await Promise.all([apiRequest('/api/vehicles'), apiRequest('/api/maintenance')]);
      setVehicles(fleet); setRecords(maintenance);
    } catch (err) { setError(err.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function createRecord(event) {
    event.preventDefault(); setError(''); setNotice('');
    try {
      await apiRequest('/api/maintenance', { method: 'POST', body: JSON.stringify(form) });
      setNotice('Maintenance scheduled.'); setForm(emptyForm); await load();
    } catch (err) { setError(err.message); }
  }

  async function setStatus(id, status) {
    setError('');
    try { await apiRequest(`/api/maintenance/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); }
    catch (err) { setError(err.message); }
  }

  return <section className="staff-section">
    <div className="section-head"><div><p className="eyebrow">FLEET CARE</p><h2>Maintenance schedule</h2></div><button className="button button-light refresh-button" onClick={load}>Refresh</button></div>
    {notice && <p className="notice success">{notice}</p>}{error && <p className="notice error">{error}</p>}
    <form className="vehicle-admin-form" onSubmit={createRecord}>
      <h3>Schedule maintenance</h3>
      <label>Vehicle<select value={form.vehicle_id} onChange={e=>setForm({...form,vehicle_id:e.target.value})} required><option value="">Choose vehicle</option>{vehicles.map(v=><option key={v.vehicle_id} value={v.vehicle_id}>{v.make} {v.model} · #{v.vehicle_id}</option>)}</select></label>
      <label>Start<input type="datetime-local" value={form.start_at} onChange={e=>setForm({...form,start_at:e.target.value})} required /></label>
      <label>End (optional)<input type="datetime-local" value={form.end_at} onChange={e=>setForm({...form,end_at:e.target.value})} /></label>
      <label>Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required /></label>
      <label>Estimated cost<input type="number" min="0" step="0.01" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})} /></label>
      <div className="vehicle-admin-actions"><button className="button button-dark">Schedule</button></div>
    </form>
    {records.length ? <div className="vehicle-admin-list">{records.map(m=><article className="vehicle-admin-row" key={m.maintenance_id}><div><strong>{m.make} {m.model}</strong><small>{m.start_at} → {m.end_at || 'Until completed'} · {m.description}{m.cost != null ? ` · ₹${Number(m.cost).toLocaleString('en-IN')}` : ''}</small></div><span className={`status status-${m.maintenance_status.toLowerCase()}`}>{m.maintenance_status}</span>{m.maintenance_status === 'SCHEDULED' && <button className="button button-light" onClick={()=>setStatus(m.maintenance_id,'IN_PROGRESS')}>Start</button>}{m.maintenance_status === 'IN_PROGRESS' && <button className="button button-light" onClick={()=>setStatus(m.maintenance_id,'COMPLETED')}>Complete</button>}{['SCHEDULED','IN_PROGRESS'].includes(m.maintenance_status) && <button className="button button-light" onClick={()=>setStatus(m.maintenance_id,'CANCELLED')}>Cancel</button>}</article>)}</div> : <p className="empty-state">No maintenance records yet.</p>}
  </section>;
}
