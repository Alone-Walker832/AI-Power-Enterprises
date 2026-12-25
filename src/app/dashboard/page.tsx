import Link from "next/link";
import { ArrowRight, MapPin, Server, UserRound } from "lucide-react";
import { Notice } from "@/components/dashboard/notice";
import { StatusPill } from "@/components/orders/status-pill";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/admin/format";
import { markUpdatesRead } from "@/lib/orders/actions";
import { listOrders } from "@/lib/orders/data.server";
import { requireUser } from "@/lib/auth/session";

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
  const [{ data: profile }, { count: addresses }, orders, updates] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    listOrders(supabase, user.id, 3),
    supabase
      .from("notifications")
      .select("id, title, body, link, created_at")
      .eq("user_id", user.id)
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);
  const unread = updates.data ?? [];

  const tasks = [
    {
      done: Boolean(profile?.full_name && profile.phone),
      label: "Add your name and phone number",
      icon: UserRound,
    },
    { done: Boolean(addresses), label: "Add your address", icon: MapPin },
  ];

  return (
    <div className="space-y-5">
      {notice && <Notice message={notice} />}
      <div className="rounded-3xl bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground shadow-lg shadow-primary/20 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-balance">
          Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
        </h1>
        <p className="mt-1 text-sm break-all text-primary-foreground/90">{user.email}</p>
      </div>

      {unread.length > 0 && (
        <section className="surface-card p-6" aria-labelledby="updates-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="updates-title" className="font-display font-bold">
              Updates
            </h2>
            <form action={markUpdatesRead}>
              <Button type="submit" variant="ghost" size="sm">
                Mark all as read
              </Button>
            </form>
          </div>
          <ul className="mt-3 space-y-2">
            {unread.map((update) => (
              <li key={update.id}>
                <Link
                  href={update.link ?? "/dashboard/orders"}
                  className="block rounded-xl border border-border/60 p-3 text-sm transition-colors hover:border-primary/50 hover:bg-primary/5"
                >
                  <span className="block font-semibold">{update.title}</span>
                  {update.body && <span className="block">{update.body}</span>}
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(update.created_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {orders.length > 0 && (
        <section className="surface-card p-6" aria-labelledby="recent-title">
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
                  <span className="font-mono text-sm font-bold">{order.order_number}</span>
                  <StatusPill status={order.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-3xl border border-border/70 bg-card p-6">
        <h2 className="font-display font-bold">Your details</h2>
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

      <Link
        href="/servers"
        className="flex items-center gap-4 rounded-3xl border border-border/70 bg-card p-6 transition-colors hover:border-primary/50"
      >
        <Server className="size-6 shrink-0 text-primary" aria-hidden="true" />
        <span className="flex-1">
          <span className="block font-display font-bold">Browse servers</span>
          <span className="text-sm text-muted-foreground">
            See the Dell and HPE range and ask us for a quotation.
          </span>
        </span>
        <ArrowRight className="size-4 text-primary" aria-hidden="true" />
      </Link>
    </div>
  );
}
