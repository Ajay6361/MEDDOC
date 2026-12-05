import * as cartService from '../services/cartService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCart = asyncHandler(async (req, res) => res.json(await cartService.buildCart(req.user._id)));

export const addToCart = asyncHandler(async (req, res) => {
  res.status(201).json(await cartService.addItem(req.user._id, req.body.productId, req.body.qty));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  res.json(await cartService.updateItem(req.user._id, req.params.productId, req.body.qty));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  res.json(await cartService.removeItem(req.user._id, req.params.productId));
});
