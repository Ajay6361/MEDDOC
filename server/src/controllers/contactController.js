import ContactMessage from '../models/ContactMessage.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const submitContact = asyncHandler(async (req, res) => {
  await ContactMessage.create(req.body);
  res.status(201).json({ message: 'Thank you. Our team will reply within one working day.' });
});
