import {
  ArrowRight,
  Bell,
  Heart,
  KeyRound,
  LifeBuoy,
  MapPin,
  Package,
  ReceiptText,
  Server,
  UserRound,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { openNotice } from "@/app/dashboard/actions";
import { Notice } from "@/components/dashboard/notice";
import { StatCard } from "@/components/dashboard/ui";
import { LiveRefresh } from "@/components/orders/live-refresh";
import { StatusPill } from "@/components/orders/status-pill";
import { formatAmount, formatDate, formatDateTime, today } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listLicenses, listNotices, unreadCount } from "@/lib/dashboard/data.server";
import { expiryText, licenseSummary, totalSpent } from "@/lib/dashboard/shared";
import { listOrders } from "@/lib/orders/data.server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My account | AI Power Enterprises" };

const NOTICES: Record<string, string> = {
  confirmed: "Your email address is confirmed.",
  password: "Your password has been changed.",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase, user } = await requireUser();
  const notice = NOTICES[(await searchParams).notice ?? ""];
  const [
    { data: profile },
    { count: addresses },
    orders,
    { count: orderCount },
    { data: priced },
    { count: openTickets },
    licenses,
    unread,
    updates,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    listOrders(supabase, user.id, 5),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("orders")
      .select("status, payment_method, agreed_amount, currency")
      .eq("user_id", user.id)
      .not("agreed_amount", "is", null)
      .limit(1000),
    supabase
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("status", ["open", "in_progress", "waiting_customer"]),
    listLicenses(supabase, user.id),
    unreadCount(supabase, user.id),
    listNotices(supabase, user.id, true),
  ]);

  const spent = totalSpent(priced ?? []);
  const on = today();
  const { active, nearest, nearestIsSoon } = licenseSummary(licenses, on);
  const tasks = [
    {
      done: Boolean(profile?.full_name && profile.phone),
      label: "Add your name and phone number",
      icon: UserRound,
    },
    { done: Boolean(addresses), label: "Add your address", icon: MapPin },
  ];
  const links = [
    { href: "/dashboard/orders", label: "My orders", icon: Package },
    { href: "/dashboard/invoices", label: "Invoices", icon: ReceiptText },
    { href: "/dashboard/support/new", label: "Get support", icon: LifeBuoy },
    { href: "/dashboard/wishlist", label: "Wishlist", icon: Heart },
    { href: "/servers", label: "Browse servers", icon: Server },
  ];

  return (
    <div className="space-y-5">
      <LiveRefresh seconds={60} />
      {notice && <Notice message={notice} />}
      <div className="rounded-3xl bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground shadow-lg shadow-primary/20 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-balance break-words">
          Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
        </h1>
        <p className="mt-1 text-sm break-all text-primary-foreground/90">{user.email}</p>
      </div>

      <div className="flex flex-wrap gap-3 *:grow *:basis-36 lg:*:basis-56">
        <StatCard href="/dashboard/orders" icon={Package} label="Orders" value={orderCount ?? 0} />
        {spent.length > 0 && (
          <StatCard
            href="/dashboard/orders"
            icon={Wallet}
            label="Total spent"
            value={spent.map(({ amount, currency }) => (
              <span key={currency} className="block text-xl">
                {formatAmount(amount, currency)}
              </span>
            ))}
            note="Verified payments only"
          />
        )}
        <StatCard
          href="/dashboard/support"
          icon={LifeBuoy}
          label="Open tickets"
          value={openTickets ?? 0}
        />
        <StatCard
          href="/dashboard/licenses"
          icon={KeyRound}
          label="Active licenses"
          value={active}
          note={nearest ? `Next ends ${formatDate(nearest.expires_on)}` : undefined}
        />
        <StatCard href="/dashboard/notifications" icon={Bell} label="Unread" value={unread} />
      </div>

      {nearest && (
        <section
          aria-label="Next license to expire"
          className={cn(
            "surface-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5",
            nearestIsSoon && "border-amber-500/70 bg-amber-500/5",
          )}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">Next license to expire</p>
            <p className="font-display font-bold break-words">{nearest.product_name}</p>
            <p className="text-sm">
              {expiryText(nearestIsSoon ? "expiring" : "active", nearest.expires_on, on)} ·{" "}
              {formatDate(nearest.expires_on)}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-semibold text-primary">
            {nearest.orders && (
              <Link href={`/dashboard/orders/${nearest.orders.order_number}`}>
                Order {nearest.orders.order_number}
              </Link>
            )}
            <Link href="/dashboard/licenses">All licenses</Link>
          </div>
        </section>
      )}

      {updates.length > 0 && (
        <section className="surface-card p-5 sm:p-6" aria-labelledby="updates-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="updates-title" className="font-display font-bold">
              New updates
            </h2>
            <Link href="/dashboard/notifications" className="text-sm font-semibold text-primary">
              All notifications
            </Link>
          </div>
          <ul className="mt-3 space-y-2">
            {updates.map((update) => (
              <li key={update.id}>
                <form action={openNotice.bind(null, update.id)}>
                  <button
                    type="submit"
                    className="block w-full rounded-xl border border-border/60 p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-primary/5"
                  >
                    <span className="block font-semibold break-words">{update.title}</span>
                    {update.body && <span className="block break-words">{update.body}</span>}
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(update.created_at)}
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {orders.length > 0 && (
        <section className="surface-card p-5 sm:p-6" aria-labelledby="recent-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="recent-title" className="font-display font-bold">
              Recent orders
            </h2>
            <Link href="/dashboard/orders" className="text-sm font-semibold text-primary">
              All orders
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-border/60">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/dashboard/orders/${order.order_number}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <span className="min-w-0">
                    <span className="block font-mono text-sm font-bold">{order.order_number}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(order.created_at)}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-3">
                    {order.agreed_amount !== null && (
                      <span className="text-sm font-bold tabular-nums">
                        {formatAmount(order.agreed_amount, order.currency)}
                      </span>
                    )}
                    <StatusPill status={order.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tasks.some((task) => !task.done) && (
        <section className="surface-card p-5 sm:p-6" aria-labelledby="details-title">
          <h2 id="details-title" className="font-display font-bold">
            Finish your details
          </h2>
          <ul className="mt-3 space-y-2">
            {tasks.map(({ done, label, icon: Icon }) => (
              <li key={label}>
                <Link
                  href="/dashboard/profile"
                  className="flex items-center gap-3 rounded-xl border border-border/60 p-3 text-sm transition-colors hover:border-primary/50 hover:bg-primary/5"
                >
                  <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {done ? "Done" : "To do"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="Quick links">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {links.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="surface-card flex items-center gap-3 p-4">
                <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="flex-1 text-sm font-semibold">{label}</span>
                <ArrowRight className="size-4 text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
