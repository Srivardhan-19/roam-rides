import { pool } from '../config/database.js';

export async function listCategories() {
  const [rows] = await pool.execute('SELECT category_id, category_name, vehicle_class FROM VEHICLE_CATEGORY ORDER BY category_name');
  return rows;
}

export async function listVehicles() {
  const [rows] = await pool.execute(
    `SELECT v.vehicle_id, vc.category_name, v.registration_number,
            v.make, v.model, v.manufacturing_year, v.fuel_type,
            v.transmission_type, v.seating_capacity, v.daily_rate,
            v.operational_status,
            (SELECT vi.image_id FROM VEHICLE_IMAGE vi WHERE vi.vehicle_id = v.vehicle_id ORDER BY vi.display_order LIMIT 1) AS primary_image_id
     FROM VEHICLE v JOIN VEHICLE_CATEGORY vc ON vc.category_id = v.category_id
     ORDER BY v.vehicle_id`
  );
  return rows;
}

export async function createVehicle(fields, staffId) {
  const [result] = await pool.execute(
    `INSERT INTO VEHICLE
     (category_id, created_by_staff_id, registration_number, make, model, manufacturing_year,
      fuel_type, transmission_type, seating_capacity, daily_rate, current_odometer, operational_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [fields.category_id, staffId, fields.registration_number, fields.make, fields.model,
      fields.manufacturing_year, fields.fuel_type, fields.transmission_type, fields.seating_capacity,
      fields.daily_rate, fields.current_odometer, fields.operational_status]
  );
  return result.insertId;
}

export async function updateVehicle(vehicleId, fields) {
  const columns = {
    category_id: 'category_id', registration_number: 'registration_number', make: 'make', model: 'model',
    manufacturing_year: 'manufacturing_year', fuel_type: 'fuel_type', transmission_type: 'transmission_type',
    seating_capacity: 'seating_capacity', daily_rate: 'daily_rate', current_odometer: 'current_odometer',
    operational_status: 'operational_status'
  };
  const keys = Object.keys(fields);
  const assignments = keys.map(key => `\`${columns[key]}\` = ?`).join(', ');
  const [result] = await pool.execute(`UPDATE VEHICLE SET ${assignments} WHERE vehicle_id = ?`, [...keys.map(key => fields[key]), vehicleId]);
  return result.affectedRows;
}

export async function findVehicle(vehicleId) {
  const [rows] = await pool.execute('SELECT vehicle_id FROM VEHICLE WHERE vehicle_id = ?', [vehicleId]);
  return rows[0] || null;
}

export async function deleteVehicleIfUnused(vehicleId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [vehicles] = await connection.execute(
      'SELECT vehicle_id FROM VEHICLE WHERE vehicle_id = ? FOR UPDATE', [vehicleId]
    );
    if (!vehicles.length) {
      await connection.rollback();
      return 'NOT_FOUND';
    }

    const [bookings] = await connection.execute(
      'SELECT booking_id FROM BOOKING WHERE vehicle_id = ? LIMIT 1 FOR UPDATE', [vehicleId]
    );
    const [maintenance] = await connection.execute(
      'SELECT maintenance_id FROM MAINTENANCE_RECORD WHERE vehicle_id = ? LIMIT 1 FOR UPDATE', [vehicleId]
    );
    if (bookings.length || maintenance.length) {
      await connection.rollback();
      return 'HAS_HISTORY';
    }

    await connection.execute('DELETE FROM VEHICLE_IMAGE WHERE vehicle_id = ?', [vehicleId]);
    await connection.execute('DELETE FROM VEHICLE WHERE vehicle_id = ?', [vehicleId]);
    await connection.commit();
    return 'DELETED';
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}

export async function addVehicleImage(vehicleId, image) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [vehicleRows] = await connection.execute('SELECT vehicle_id FROM VEHICLE WHERE vehicle_id = ? FOR UPDATE', [vehicleId]);
    if (!vehicleRows.length) {
      await connection.rollback();
      return null;
    }
    const [orders] = await connection.execute('SELECT COALESCE(MAX(display_order), 0) + 1 AS next_order FROM VEHICLE_IMAGE WHERE vehicle_id = ?', [vehicleId]);
    const [result] = await connection.execute(
      `INSERT INTO VEHICLE_IMAGE (vehicle_id, image_data, content_type, image_description, display_order)
       VALUES (?, ?, ?, ?, ?)`,
      [vehicleId, image.bytes, image.contentType, image.description || null, orders[0].next_order]
    );
    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}

export async function getVehicleImage(vehicleId, imageId) {
  const [rows] = await pool.execute(
    'SELECT image_data, content_type FROM VEHICLE_IMAGE WHERE vehicle_id = ? AND image_id = ?',
    [vehicleId, imageId]
  );
  return rows[0] || null;
}
