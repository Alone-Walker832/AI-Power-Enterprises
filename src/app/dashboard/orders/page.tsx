import { ArrowRight, Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/content/empty-state";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { StatusPill } from "@/components/orders/status-pill";
import { formatDateTime } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/data.server";

export const metadata: Metadata = { title: "My orders | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/orders");
  const orders = await listOrders(supabase, user.id);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold">My orders</h1>
      <LiveRefresh seconds={60} />
      {orders.length === 0 ? (
        <EmptyState icon={Package} title="No orders yet">
          When you place an order it appears here with its status.{" "}
          <Link href="/products" className="font-semibold text-primary underline">
            Browse products
          </Link>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/dashboard/orders/${order.order_number}`}
                className="surface-card flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:border-primary/50"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-sm font-bold">{order.order_number}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(order.created_at)} · {order.count}{" "}
                    {order.count === 1 ? "item" : "items"}
                  </span>
                </span>
                <span className="flex items-center gap-3">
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
