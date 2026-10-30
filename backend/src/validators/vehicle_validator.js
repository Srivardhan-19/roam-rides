const fuelTypes = ['PETROL', 'DIESEL', 'ELECTRIC', 'HYBRID', 'OTHER'];
const transmissions = ['MANUAL', 'AUTOMATIC', 'CVT', 'NOT_APPLICABLE'];
const statuses = ['ACTIVE', 'UNAVAILABLE', 'MAINTENANCE', 'RETIRED'];
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function validateVehicle(body = {}, { partial = false } = {}) {
  const value = {
    category_id: Number(body.category_id),
    registration_number: String(body.registration_number || '').trim().toUpperCase(),
    make: String(body.make || '').trim(),
    model: String(body.model || '').trim(),
    manufacturing_year: Number(body.manufacturing_year),
    fuel_type: body.fuel_type,
    transmission_type: body.transmission_type || 'NOT_APPLICABLE',
    seating_capacity: body.seating_capacity === '' || body.seating_capacity == null ? null : Number(body.seating_capacity),
    daily_rate: Number(body.daily_rate),
    current_odometer: body.current_odometer === '' || body.current_odometer == null ? 0 : Number(body.current_odometer),
    operational_status: body.operational_status || 'ACTIVE'
  };

  if (partial) {
    const allowed = ['category_id', 'registration_number', 'make', 'model', 'manufacturing_year', 'fuel_type', 'transmission_type', 'seating_capacity', 'daily_rate', 'current_odometer', 'operational_status'];
    const patch = {};
    for (const key of allowed) if (Object.hasOwn(body, key)) patch[key] = value[key];
    if (!Object.keys(patch).length) return 'Provide at least one vehicle field to update.';
    Object.assign(value, patch);
    for (const [key, field] of Object.entries(patch)) {
      const error = validateField(key, field);
      if (error) return error;
    }
    return patch;
  }

  for (const key of ['category_id', 'registration_number', 'make', 'model', 'manufacturing_year', 'fuel_type', 'transmission_type', 'seating_capacity', 'daily_rate', 'current_odometer', 'operational_status']) {
    const error = validateField(key, value[key]);
    if (error) return error;
  }
  return value;
}

function validateField(key, value) {
  if (key === 'category_id' && (!Number.isInteger(value) || value < 1)) return 'Choose a valid vehicle category.';
  if (key === 'registration_number' && (!value || value.length > 30)) return 'Registration number is required (max 30 characters).';
  if (key === 'make' && (!value || value.length > 80)) return 'Make is required (max 80 characters).';
  if (key === 'model' && (!value || value.length > 80)) return 'Model is required (max 80 characters).';
  if (key === 'manufacturing_year' && (!Number.isInteger(value) || value < 1980 || value > new Date().getFullYear() + 1)) return 'Enter a valid manufacturing year.';
  if (key === 'fuel_type' && !fuelTypes.includes(value)) return 'Choose a valid fuel type.';
  if (key === 'transmission_type' && !transmissions.includes(value)) return 'Choose a valid transmission type.';
  if (key === 'seating_capacity' && value !== null && (!Number.isInteger(value) || value < 1 || value > 100)) return 'Seating capacity must be a positive whole number.';
  if (key === 'daily_rate' && (!Number.isFinite(value) || value < 0)) return 'Daily rate must be zero or more.';
  if (key === 'current_odometer' && (!Number.isFinite(value) || value < 0)) return 'Odometer must be zero or more.';
  if (key === 'operational_status' && !statuses.includes(value)) return 'Choose a valid operational status.';
  return null;
}

export function validateImage(body = {}) {
  const contentType = String(body.content_type || '').toLowerCase();
  const base64 = String(body.image_base64 || '');
  const description = String(body.image_description || '').trim();
  if (!imageTypes.includes(contentType)) return 'Image must be JPEG, PNG, or WebP.';
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return 'Provide a valid base64-encoded image.';
  const estimatedBytes = Math.floor(base64.length * 3 / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES) return 'Image must be 4 MB or smaller.';
  if (description.length > 255) return 'Image description must be 255 characters or fewer.';
  return { contentType, base64, description };
}
