import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

const emptyVehicle = {
  category_id: '', registration_number: '', make: '', model: '', manufacturing_year: new Date().getFullYear(),
  fuel_type: 'PETROL', transmission_type: 'MANUAL', seating_capacity: '', daily_rate: '',
  current_odometer: '0', operational_status: 'ACTIVE'
};

async function encodeImage(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

export default function ManageVehicles({ isAdmin = false }) {
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyVehicle);
  const [imageFile, setImageFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  async function loadData() {
    setLoading(true); setError('');
    try {
      const [vehicleRows, categoryRows] = await Promise.all([
        apiRequest('/api/vehicles'), apiRequest('/api/vehicles/categories')
      ]);
      setVehicles(vehicleRows);
      setCategories(categoryRows);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadData(); }, []);

  function changeField(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
  }

  function startEditing(vehicle) {
    const category = categories.find(item => item.category_name === vehicle.category_name);
    setEditingId(vehicle.vehicle_id);
    setForm({
      category_id: String(category?.category_id || ''), registration_number: vehicle.registration_number,
      make: vehicle.make, model: vehicle.model, manufacturing_year: vehicle.manufacturing_year,
      fuel_type: vehicle.fuel_type, transmission_type: vehicle.transmission_type,
      seating_capacity: vehicle.seating_capacity ?? '', daily_rate: vehicle.daily_rate,
      current_odometer: vehicle.current_odometer, operational_status: vehicle.operational_status
    });
    setImageFile(null);
    setNotice(''); setError('');
    document.getElementById('vehicle-management-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null); setForm(emptyVehicle); setImageFile(null);
  }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const url = editingId ? `/api/vehicles/${editingId}` : '/api/vehicles';
      const result = await apiRequest(url, {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      const vehicleId = editingId || result.vehicle_id;
      if (imageFile) {
        const image_base64 = await encodeImage(imageFile);
        await apiRequest(`/api/vehicles/${vehicleId}/images`, {
          method: 'POST',
          body: JSON.stringify({ image_base64, content_type: imageFile.type, image_description: imageFile.name })
        });
      }
      setNotice(editingId ? `Vehicle #${vehicleId} updated.` : `Vehicle #${vehicleId} added to the fleet.`);
      resetForm();
      await loadData();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function deleteListing(vehicle) {
    const confirmed = window.confirm(
      `Delete ${vehicle.make} ${vehicle.model} and its images? Vehicles with booking or maintenance history must be retired instead.`
    );
    if (!confirmed) return;
    setDeletingId(vehicle.vehicle_id); setError(''); setNotice('');
    try {
      const result = await apiRequest(`/api/vehicles/${vehicle.vehicle_id}`, { method: 'DELETE' });
      setNotice(result.message);
      if (editingId === vehicle.vehicle_id) resetForm();
      await loadData();
    } catch (err) { setError(err.message); }
    finally { setDeletingId(null); }
  }

  return <section className="staff-section vehicle-management" id="vehicle-management">
    <div className="section-head"><div><p className="eyebrow">STAFF AREA · AUTHENTICATED</p><h2>Manage the fleet</h2></div><button className="button button-light refresh-button" onClick={loadData} disabled={loading}>Refresh</button></div>
    <p className="staff-note">Vehicle details and uploaded images are saved to MySQL. Images are stored in VEHICLE_IMAGE.</p>
    {notice && <p className="notice success vehicle-notice">{notice}</p>}{error && <p className="notice error vehicle-notice">{error}</p>}
    <form className="vehicle-admin-form" id="vehicle-management-form" onSubmit={submit}>
      <h3>{editingId ? `Edit vehicle #${editingId}` : 'Add a vehicle'}</h3>
      <label>Category<select name="category_id" value={form.category_id} onChange={changeField} required><option value="">Select category</option>{categories.map(category => <option key={category.category_id} value={category.category_id}>{category.category_name} · {category.vehicle_class.replace('_', ' ')}</option>)}</select></label>
      <label>Registration number<input name="registration_number" value={form.registration_number} onChange={changeField} maxLength="30" required /></label>
      <label>Make<input name="make" value={form.make} onChange={changeField} maxLength="80" required /></label>
      <label>Model<input name="model" value={form.model} onChange={changeField} maxLength="80" required /></label>
      <label>Manufacturing year<input name="manufacturing_year" type="number" min="1980" max={new Date().getFullYear() + 1} value={form.manufacturing_year} onChange={changeField} required /></label>
      <label>Fuel type<select name="fuel_type" value={form.fuel_type} onChange={changeField}><option>PETROL</option><option>DIESEL</option><option>ELECTRIC</option><option>HYBRID</option><option>OTHER</option></select></label>
      <label>Transmission<select name="transmission_type" value={form.transmission_type} onChange={changeField}><option>MANUAL</option><option>AUTOMATIC</option><option>CVT</option><option>NOT_APPLICABLE</option></select></label>
      <label>Seats<input name="seating_capacity" type="number" min="1" max="100" value={form.seating_capacity} onChange={changeField} /></label>
      <label>Daily rate<input name="daily_rate" type="number" min="0" step="0.01" value={form.daily_rate} onChange={changeField} required /></label>
      <label>Current odometer<input name="current_odometer" type="number" min="0" step="0.1" value={form.current_odometer} onChange={changeField} required /></label>
      {editingId && <label>Operational status<select name="operational_status" value={form.operational_status} onChange={changeField}><option>ACTIVE</option><option>UNAVAILABLE</option><option>MAINTENANCE</option><option>RETIRED</option></select></label>}
      <label className="vehicle-image-input">Vehicle image (JPEG, PNG, WebP; max 4 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setImageFile(event.target.files?.[0] || null)} /></label>
      <div className="vehicle-admin-actions"><button className="button button-dark" type="submit" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Add vehicle'}</button>{editingId && <button className="button button-light" type="button" onClick={resetForm}>Cancel edit</button>}</div>
    </form>
    <div className="vehicle-admin-list"><h3>Current listings</h3>{loading ? <p className="empty-state">Loading vehicles…</p> : vehicles.map(vehicle => <article className={`vehicle-admin-row ${isAdmin ? 'vehicle-admin-row-admin' : ''}`} key={vehicle.vehicle_id}><div><span className="history-id">#{vehicle.vehicle_id}</span><strong>{vehicle.make} {vehicle.model}</strong><small>{vehicle.registration_number} · {vehicle.category_name} · ₹{Number(vehicle.daily_rate).toLocaleString('en-IN')}/day</small></div><span className={`status status-${vehicle.operational_status.toLowerCase()}`}>{vehicle.operational_status}</span><button className="button button-light" type="button" onClick={() => startEditing(vehicle)}>Edit</button>{isAdmin && <button className="button button-delete" type="button" disabled={deletingId === vehicle.vehicle_id} onClick={() => deleteListing(vehicle)}>{deletingId === vehicle.vehicle_id ? 'Deleting…' : 'Delete'}</button>}</article>)}</div>
  </section>;
}
