import { toPaise } from '../utils/money.js';

// Store policy. Change these values in one place if the business rules change.
export const FREE_DELIVERY_THRESHOLD_PAISE = toPaise(499);
export const DELIVERY_FEE_PAISE = toPaise(49);

// Every total is calculated here, on the server. Client-side totals are only for display.
export function computeTotals(lines) {
  let subtotalPaise = 0;
  let discountPaise = 0;
  for (const line of lines) {
    subtotalPaise += line.unitPricePaise * line.qty;
    if (line.mrpPaise > line.unitPricePaise) {
      discountPaise += (line.mrpPaise - line.unitPricePaise) * line.qty;
    }
  }
  const deliveryFeePaise = subtotalPaise === 0 || subtotalPaise >= FREE_DELIVERY_THRESHOLD_PAISE ? 0 : DELIVERY_FEE_PAISE;
  return {
    subtotalPaise,
    discountPaise,
    deliveryFeePaise,
    totalPaise: subtotalPaise + deliveryFeePaise,
  };
}
