import { httpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const clearDefaults = (user) => user.addresses.forEach((a) => { a.isDefault = false; });

export const listAddresses = (req, res) => res.json({ addresses: req.user.addresses });

export const addAddress = asyncHandler(async (req, res) => {
  const user = req.user;
  if (req.body.isDefault || user.addresses.length === 0) clearDefaults(user);
  user.addresses.push({ ...req.body, isDefault: req.body.isDefault || user.addresses.length === 0 });
  await user.save();
  res.status(201).json({ addresses: user.addresses });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) throw httpError(404, 'Address not found');
  if (req.body.isDefault) clearDefaults(req.user);
  Object.assign(addr, req.body);
  await req.user.save();
  res.json({ addresses: req.user.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) throw httpError(404, 'Address not found');
  const wasDefault = addr.isDefault;
  addr.deleteOne();
  if (wasDefault && req.user.addresses[0]) req.user.addresses[0].isDefault = true;
  await req.user.save();
  res.json({ addresses: req.user.addresses });
});
