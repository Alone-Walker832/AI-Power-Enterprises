/** Small pieces shared by the order and invoice screens. */
import { PAYMENT_METHODS } from "@/lib/admin/order-status";
import { PAYMENT_LABELS } from "@/lib/orders/shared";

export const PaymentOptions = () =>
  PAYMENT_METHODS.map((method) => (
    <option key={method} value={method}>
      {PAYMENT_LABELS[method]}
    </option>
  ));
