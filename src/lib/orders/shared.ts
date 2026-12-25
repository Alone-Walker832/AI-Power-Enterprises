/** What the customer's order screens and documents say. No server imports: tests load this. */
import type { OrderStatus, PaymentMethod } from "../admin/order-status.ts";
import { formatAmount } from "../admin/format.ts";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
  bank_transfer: "Bank Transfer",
  cash_on_delivery: "Cash on Delivery",
};

export const STATUS_TEXT: Record<OrderStatus, { label: string; note: string }> = {
  pending_approval: {
    label: "Pending approval",
    note: "Our team will contact you to discuss price and payment.",
  },
  contacted: { label: "Contacted", note: "We have been in touch about your order." },
  approved: { label: "Approved", note: "Your order is approved." },
  payment_pending: { label: "Payment pending", note: "We are waiting for your payment." },
  paid: { label: "Paid", note: "Your payment has been verified." },
  processing: { label: "Processing", note: "Your order is being prepared." },
  completed: { label: "Completed", note: "This order is complete." },
  cancelled: { label: "Cancelled", note: "This order was cancelled." },
};

/** A customer may cancel only before approval; row level security says the same. */
export const CUSTOMER_CANCELLABLE: readonly OrderStatus[] = ["pending_approval", "contacted"];

export const PRICE_TO_BE_DISCUSSED = "Price to be discussed";

export const amountText = (amount: number | string | null | undefined, currency = "PKR") =>
  amount === null || amount === undefined ? PRICE_TO_BE_DISCUSSED : formatAmount(amount, currency);

export const ORDER_NUMBER = /^AIPE-\d{4}-\d{5,}$/;

/** A sentence for each refusal of public.place_order(). */
export function placeOrderError(message: string): string {
  const stock = /not_enough_stock: (.+)$/.exec(message);
  if (stock) return `We do not have that many of “${stock[1]}”. Lower the quantity in your cart.`;
  if (message.includes("cart_empty")) {
    return "Your cart is empty. If you just placed an order, you will find it under My orders.";
  }
  if (message.includes("item_unavailable")) {
    return "An item in your cart is no longer available. Remove it and try again.";
  }
  if (message.includes("too_many_orders")) {
    return "You have placed several orders in the last hour. Please try again later or contact us.";
  }
  if (message.includes("account_blocked")) return "This account is suspended.";
  if (message.includes("details_missing")) return "Please check your address and payment method.";
  return "We could not place your order. Nothing was saved. Please try again.";
}

const WIN_ANSI_EXTRAS = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";

/** Text with the look-alike characters the built-in PDF fonts lack swapped for ones they have. */
export const pdfText = (value: string) =>
  value
    .replace(/[\u2010\u2011\u2012]/g, "-")
    .replace(/[\u2000-\u200A\u202F\u205F]/g, " ")
    .replace(/[\u200B-\u200F\uFEFF]/g, "")
    .replace(/[\r\n\t]+/g, " ");

/**
 * Whether the built-in PDF fonts can write all of this. They cover Western European letters only,
 * so for Urdu and other scripts the browser's print view is offered instead of a broken file.
 */
export const fitsPdfFont = (values: readonly (string | null | undefined)[]) =>
  values.every((value) =>
    [...pdfText(value ?? "")].every((character) => {
      const code = character.codePointAt(0)!;
      return (
        (code >= 0x20 && code <= 0x7e) ||
        (code >= 0xa0 && code <= 0xff) ||
        WIN_ANSI_EXTRAS.includes(character)
      );
    }),
  );
