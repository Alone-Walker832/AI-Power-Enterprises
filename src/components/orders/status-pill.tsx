import type { OrderStatus } from "@/lib/admin/order-status";
import { STATUS_TEXT } from "@/lib/orders/shared";
import { cn } from "@/lib/utils";

const TONES: Partial<Record<OrderStatus, string>> = {
  approved: "border-emerald-500/50 bg-emerald-500/10",
  paid: "border-emerald-500/50 bg-emerald-500/10",
  completed: "border-emerald-500/50 bg-emerald-500/10",
  cancelled: "border-destructive/40 bg-destructive/10",
  pending_approval: "border-amber-500/50 bg-amber-500/10",
  payment_pending: "border-amber-500/50 bg-amber-500/10",
};

/** The status in words; the colour is only a second cue. */
export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap text-foreground",
        TONES[status] ?? "border-primary/40 bg-primary/10",
      )}
    >
      {STATUS_TEXT[status].label}
    </span>
  );
}
