import * as orderService from '../services/orderService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createOrder = asyncHandler(async (req, res) => {
  res.status(201).json(await orderService.createOrder(req.user, req.body));
});

export const confirmPayment = asyncHandler(async (req, res) => {
  res.json(await orderService.confirmPayment(req.user, req.params.id, req.body));
});

export const listOrders = asyncHandler(async (req, res) => {
  res.json({ orders: await orderService.listOrdersForUser(req.user._id) });
});

export const getOrder = asyncHandler(async (req, res) => {
  res.json({ order: await orderService.getOrderForUser(req.user._id, req.params.id) });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  res.json({ order: await orderService.cancelOrderByCustomer(req.user, req.params.id) });
});
