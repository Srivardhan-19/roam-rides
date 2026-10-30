import { addVehicle, editVehicle, getVehicleImage, listCategories, listVehicles, removeVehicle, uploadVehicleImage } from '../services/vehicles_service.js';
import { validateImage, validateVehicle } from '../validators/vehicle_validator.js';

export async function getCategories(_req, res, next) {
  try { res.json(await listCategories()); } catch (error) { next(error); }
}

export async function getVehicles(_req, res, next) {
  try { res.json(await listVehicles()); } catch (error) { next(error); }
}

export async function postVehicle(req, res, next) {
  const fields = validateVehicle(req.body);
  if (typeof fields === 'string') return res.status(400).json({ error: fields });
  try {
    const vehicleId = await addVehicle(fields, req.auth.userId);
    res.status(201).json({ vehicle_id: vehicleId, message: 'Vehicle listing created.' });
  } catch (error) { next(error); }
}

export async function patchVehicle(req, res, next) {
  const vehicleId = Number(req.params.vehicleId);
  if (!Number.isInteger(vehicleId) || vehicleId < 1) return res.status(400).json({ error: 'Provide a valid vehicle ID.' });
  const fields = validateVehicle(req.body, { partial: true });
  if (typeof fields === 'string') return res.status(400).json({ error: fields });
  try {
    const updated = await editVehicle(vehicleId, fields);
    if (!updated) return res.status(404).json({ error: 'Vehicle not found.' });
    res.json({ vehicle_id: vehicleId, message: 'Vehicle listing updated.' });
  } catch (error) { next(error); }
}

export async function deleteVehicle(req, res, next) {
  const vehicleId = Number(req.params.vehicleId);
  if (!Number.isInteger(vehicleId) || vehicleId < 1) return res.status(400).json({ error: 'Provide a valid vehicle ID.' });
  try {
    const outcome = await removeVehicle(vehicleId);
    if (outcome === 'NOT_FOUND') return res.status(404).json({ error: 'Vehicle not found.' });
    if (outcome === 'HAS_HISTORY') {
      return res.status(409).json({ error: 'This vehicle has booking or maintenance history. Retire it instead to preserve records.' });
    }
    res.json({ vehicle_id: vehicleId, message: 'Vehicle and its images were deleted.' });
  } catch (error) { next(error); }
}

export async function postVehicleImage(req, res, next) {
  const vehicleId = Number(req.params.vehicleId);
  if (!Number.isInteger(vehicleId) || vehicleId < 1) return res.status(400).json({ error: 'Provide a valid vehicle ID.' });
  const image = validateImage(req.body);
  if (typeof image === 'string') return res.status(400).json({ error: image });
  try {
    const imageId = await uploadVehicleImage(vehicleId, image);
    if (!imageId) return res.status(404).json({ error: 'Vehicle not found.' });
    res.status(201).json({ vehicle_id: vehicleId, image_id: imageId, message: 'Vehicle image uploaded.' });
  } catch (error) { next(error); }
}

export async function getImage(req, res, next) {
  const vehicleId = Number(req.params.vehicleId);
  const imageId = Number(req.params.imageId);
  if (!Number.isInteger(vehicleId) || vehicleId < 1 || !Number.isInteger(imageId) || imageId < 1) {
    return res.status(400).json({ error: 'Provide valid vehicle and image IDs.' });
  }
  try {
    const image = await getVehicleImage(vehicleId, imageId);
    if (!image) return res.status(404).json({ error: 'Image not found.' });
    res.set('Cache-Control', 'public, max-age=3600');
    res.type(image.content_type).send(image.image_data);
  } catch (error) { next(error); }
}
