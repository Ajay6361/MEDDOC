// Money arrives from the server as integer paise. Convert only for display.
export const rupees = (paise = 0) =>
  `₹${(Number(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const dateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

export const dateOnly = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

export const STATUS_LABELS = {
  pending_payment: 'Awaiting payment',
  placed: 'Order placed',
  packed: 'Packed',
  dispatched: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const PAYMENT_LABELS = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refund_initiated: 'Refund initiated',
  refunded: 'Refunded',
};
