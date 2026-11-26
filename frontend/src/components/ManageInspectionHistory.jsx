import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
export default function ManageInspectionHistory() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingId, setSavingId] = useState(null);
  const load = useCallback(async () => { try { setRows(await apiRequest('/api/rentals/history')); } catch (err) { setError(err.message); } }, []);
  useEffect(() => { load(); }, [load]);

  async function resolveDamage(row, form) {
    setError(''); setNotice(''); setSavingId(row.damage_id);
    try {
      await apiRequest(`/api/rentals/damage/${row.damage_id}/status`, { method: 'PATCH', body: JSON.stringify(form) });
      setNotice(`Damage report #${row.damage_id} updated.`);
      await load();
    } catch (err) { setError(err.message); }
    finally { setSavingId(null); }
  }

  return <section className="staff-section">
    <div className="section-head"><div><p className="eyebrow">CONDITION RECORDS</p><h2>Inspections &amp; damage</h2></div><button className="button button-light refresh-button" onClick={load}>Refresh</button></div>
    {notice && <p className="notice success">{notice}</p>}{error && <p className="notice error">{error}</p>}
    {!rows.length ? <p className="empty-state">No inspection records yet. They are created when staff records pickup or return.</p> : <div className="vehicle-admin-list">{rows.map(row=><article className="staff-booking" key={`${row.inspection_id}-${row.damage_id || 'none'}`}><div><strong>Booking #{row.booking_id} · {row.make} {row.model}</strong><small>{row.inspection_stage} · {row.inspected_at}</small><p>{row.condition_notes}</p></div>{row.damage_id ? <DamageEditor row={row} onSave={resolveDamage} saving={savingId === row.damage_id}/> : <span>{row.damage_found ? 'Damage reported' : 'No damage reported'}</span>}</article>)}</div>}
  </section>;
}

function DamageEditor({ row, onSave, saving }) {
  const [form, setForm] = useState({ status: row.resolution_status, estimated_cost: row.estimated_cost ?? '', final_cost: row.final_cost ?? '' });
  if (row.resolution_status === 'RESOLVED') return <span className="status status-completed">RESOLVED</span>;
  return <form className="damage-editor" onSubmit={e=>{e.preventDefault();onSave(row,form);}}><strong>{row.damage_description}</strong><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="OPEN">OPEN</option><option value="RESOLVED">RESOLVED</option></select></label><label>Estimate<input type="number" min="0" step="0.01" value={form.estimated_cost} onChange={e=>setForm({...form,estimated_cost:e.target.value})}/></label><label>Final cost<input type="number" min="0" step="0.01" value={form.final_cost} onChange={e=>setForm({...form,final_cost:e.target.value})}/></label><button className="button button-light" disabled={saving}>{saving ? 'Saving…' : 'Save damage update'}</button></form>;
}
