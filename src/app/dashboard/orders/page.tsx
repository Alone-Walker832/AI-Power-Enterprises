import { ArrowRight, Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { PageTitle } from "@/components/dashboard/ui";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { StatusPill } from "@/components/orders/status-pill";
import { formatAmount, formatDateTime } from "@/lib/admin/format";
import { ORDER_STATUSES } from "@/lib/admin/order-status";
import { requireUser } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/data.server";
import { STATUS_TEXT } from "@/lib/orders/shared";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My orders | AI Power Enterprises" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { supabase, user } = await requireUser("/dashboard/orders");
  const asked = (await searchParams).status;
  const status = ORDER_STATUSES.find((value) => value === asked);
  const orders = await listOrders(supabase, user.id, 100, status);
  const chips = [
    { href: "/dashboard/orders", text: "All", active: !status },
    ...ORDER_STATUSES.map((value) => ({
      href: `/dashboard/orders?status=${value}`,
      text: STATUS_TEXT[value].label,
      active: status === value,
    })),
  ];

  return (
    <div className="space-y-5">
      <PageTitle title="My orders" />
      <LiveRefresh seconds={60} />
      <nav aria-label="Filter by status">
        <ul className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li key={chip.text}>
              <Link
                href={chip.href}
                scroll={false}
                aria-current={chip.active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors",
                  chip.active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50",
                )}
              >
                {chip.text}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {orders.length === 0 ? (
        <EmptyState icon={Package} title={status ? "No orders with this status" : "No orders yet"}>
          {status ? (
            <Link href="/dashboard/orders" className="font-semibold text-primary underline">
              Show all orders
            </Link>
          ) : (
            <>
              When you place an order it appears here with its status.{" "}
              <Link href="/products" className="font-semibold text-primary underline">
                Browse products
              </Link>
            </>
          )}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/dashboard/orders/${order.order_number}`}
                className="surface-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-sm font-bold">{order.order_number}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(order.created_at)} · {order.count}{" "}
                    {order.count === 1 ? "item" : "items"}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-3">
                  {order.agreed_amount !== null && (
                    <span className="font-display text-sm font-bold tabular-nums">
                      {formatAmount(order.agreed_amount, order.currency)}
                    </span>
                  )}
                  <StatusPill status={order.status} />
                  <ArrowRight className="size-4 text-primary" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
