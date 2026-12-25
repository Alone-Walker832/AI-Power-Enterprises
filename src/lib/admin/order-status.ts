/**
 * The order flow, as the screens show it. The database enforces the same flow in
 * private.check_order_status(); scripts/test-db.mjs compares the two for every pair of statuses,
 * so they cannot drift apart. No imports: the database test loads this file directly.
 */
export const ORDER_STATUSES = [
  "pending_approval",
  "contacted",
  "approved",
  "payment_pending",
  "paid",
  "processing",
  "completed",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const NEXT_ORDER_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_approval: ["contacted", "approved", "cancelled"],
  contacted: ["approved", "cancelled"],
  approved: ["payment_pending", "processing", "cancelled"],
  payment_pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const PAYMENT_METHODS = [
  "easypaisa",
  "jazzcash",
  "bank_transfer",
  "cash_on_delivery",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const isOrderStatus = (value: unknown): value is OrderStatus =>
  ORDER_STATUSES.includes(value as OrderStatus);

export const isPaymentMethod = (value: unknown): value is PaymentMethod =>
  PAYMENT_METHODS.includes(value as PaymentMethod);

/** What, besides the flow, decides whether a step is open. */
export interface OrderFacts {
  status: OrderStatus;
  agreedAmount: number | string | null;
  paymentMethod: string | null;
  paymentVerified: boolean;
}

const NEEDS_AMOUNT: readonly OrderStatus[] = ["payment_pending", "paid", "processing", "completed"];

/**
 * Why a step the flow allows is not open yet, or null. The database enforces the same conditions
 * in private.check_order_rules(); scripts/test-db.mjs compares the two.
 */
export function blockedReason(order: OrderFacts, to: OrderStatus): string | null {
  if (order.agreedAmount === null && NEEDS_AMOUNT.includes(to)) {
    return "Record the agreed amount first.";
  }
  if (
    order.status === "approved" &&
    to === "processing" &&
    order.paymentMethod !== "cash_on_delivery"
  ) {
    return "Only Cash on Delivery goes straight to processing.";
  }
  if ((to === "paid" || to === "completed") && !order.paymentVerified) {
    return "Add a verified payment record first.";
  }
  return null;
}
