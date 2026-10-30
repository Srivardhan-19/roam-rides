import { addVehicleImage, createVehicle, deleteVehicleIfUnused, findVehicle, getVehicleImage, listCategories, listVehicles, updateVehicle } from '../repositories/vehicles_repository.js';

export { listCategories, listVehicles, getVehicleImage };

export async function addVehicle(fields, staffId) {
  try { return await createVehicle(fields, staffId); }
  catch (error) {
    if (error.code === 'ER_DUP_ENTRY') { error.status = 409; error.message = 'That registration number is already listed.'; }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') { error.status = 400; error.message = 'Choose an existing vehicle category.'; }
    throw error;
  }
}

export async function editVehicle(vehicleId, fields) {
  if (!(await findVehicle(vehicleId))) return null;
  try { await updateVehicle(vehicleId, fields); return true; }
  catch (error) {
    if (error.code === 'ER_DUP_ENTRY') { error.status = 409; error.message = 'That registration number is already listed.'; }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') { error.status = 400; error.message = 'Choose an existing vehicle category.'; }
    throw error;
  }
}

export async function removeVehicle(vehicleId) {
  return deleteVehicleIfUnused(vehicleId);
}

export async function uploadVehicleImage(vehicleId, image) {
  const imageId = await addVehicleImage(vehicleId, {
    ...image,
    bytes: Buffer.from(image.base64, 'base64')
  });
  return imageId;
}
