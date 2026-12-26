import Link from "next/link";
import {
  AlarmClock,
  Banknote,
  Boxes,
  Inbox,
  Package,
  Plus,
  ShoppingCart,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import {
  Cell,
  EmptyState,
  PageHeader,
  Panel,
  RowLink,
  StatusBadge,
  Table,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { unwrap } from "@/lib/admin/errors";
import { formatAmount, formatDateTime } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { markUpdatesRead } from "@/lib/admin/actions/operations";
import { noticeTarget } from "@/lib/dashboard/shared";

interface Stats {
  orders_total: number;
  orders_pending: number;
  agreed_total: number;
  agreed_orders: number;
  low_stock: number;
  unknown_stock: number;
  expiring_licenses: number;
  expired_licenses: number;
  new_enquiries: number;
  open_tickets: number;
}

function Stat({
  href,
  icon: Icon,
  label,
  value,
  note,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  value: string | number;
  note: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/50"
    >
      <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {label}
        <Icon className="size-4 text-primary" aria-hidden="true" />
      </span>
      <span className="mt-2 block font-display text-2xl font-bold break-words">{value}</span>
      <span className="text-xs text-muted-foreground">{note}</span>
    </Link>
  );
}

export default async function Page() {
  const { home, supabase, user } = await requireAdmin();
  const [stats, orders, enquiries, updates] = await Promise.all([
    supabase.rpc("admin_dashboard_stats"),
    supabase
      .from("orders")
      .select("id, order_number, contact_name, status, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("contact_requests")
      .select("id, name, company, status, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    // An administrator may read every notice; only their own belong here.
    supabase
      .from("notifications")
      .select("id, title, body, order_id, ticket_id, license_id, created_at")
      .eq("user_id", user.id)
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  const unread = unwrap(updates) ?? [];
  const s = unwrap(stats) as Stats;
  const recentOrders = unwrap(orders) ?? [];
  const recentEnquiries = unwrap(enquiries) ?? [];

  return (
    <>
      <PageHeader title="Dashboard" description="Today at a glance, in Pakistan time." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          href={`${home}/orders`}
          icon={ShoppingCart}
          label="Orders"
          value={s.orders_total}
          note={`${s.orders_pending} waiting for approval`}
        />
        <Stat
          href={`${home}/orders`}
          icon={Banknote}
          label="Agreed amounts"
          value={formatAmount(s.agreed_total)}
          note={`${s.agreed_orders} ${s.agreed_orders === 1 ? "order" : "orders"} with an amount, cancelled excluded`}
        />
        <Stat
          href={`${home}/inventory`}
          icon={Boxes}
          label="Low stock"
          value={s.low_stock}
          note={`Below 5. ${s.unknown_stock} not counted`}
        />
        <Stat
          href={`${home}/sla`}
          icon={AlarmClock}
          label="Expiring in 7 days"
          value={s.expiring_licenses}
          note={`${s.expired_licenses} already expired`}
        />
        <Stat
          href={`${home}/enquiries?status=new`}
          icon={Inbox}
          label="New enquiries"
          value={s.new_enquiries}
          note="From the website forms"
        />
        <Stat
          href={`${home}/tickets`}
          icon={Ticket}
          label="Open tickets"
          value={s.open_tickets}
          note="Open or in progress"
        />
      </div>

      {unread.length > 0 && (
        <Panel title="New notifications">
          <ul className="space-y-2 text-sm">
            {unread.map((notice) => (
              <li key={notice.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {noticeTarget(notice) ? (
                    <RowLink href={`${home}/${noticeTarget(notice)}`}>{notice.title}</RowLink>
                  ) : (
                    <strong>{notice.title}</strong>
                  )}
                  {notice.body && (
                    <span className="block text-muted-foreground">{notice.body}</span>
                  )}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDateTime(notice.created_at)}
                </span>
              </li>
            ))}
          </ul>
          <form action={markUpdatesRead} className="mt-3">
            <Button type="submit" variant="outline" className="rounded-xl">
              Mark all as read
            </Button>
          </form>
        </Panel>
      )}

      <Panel title="Quick links">
        <div className="flex flex-wrap gap-2">
          {[
            { href: "servers/new", label: "New server", icon: Plus },
            { href: "products/new", label: "New product", icon: Plus },
            { href: "blog/new", label: "New post", icon: Plus },
            { href: "faqs/new", label: "New FAQ", icon: Plus },
            { href: "inventory", label: "Adjust stock", icon: Package },
          ].map(({ href, label, icon: Icon }) => (
            <Button key={href} asChild variant="outline" className="rounded-xl">
              <Link href={`${home}/${href}`} prefetch={false}>
                <Icon aria-hidden="true" /> {label}
              </Link>
            </Button>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 2xl:grid-cols-2">
        <Panel title="Recent orders">
          {recentOrders.length === 0 ? (
            <EmptyState title="No orders yet" />
          ) : (
            <Table head={["Order", "Customer", "Status", "Placed"]}>
              {recentOrders.map((order) => (
                <tr key={order.id}>
                  <Cell>
                    <RowLink href={`${home}/orders/${order.id}`}>{order.order_number}</RowLink>
                  </Cell>
                  <Cell>{order.contact_name}</Cell>
                  <Cell>
                    <StatusBadge value={order.status} />
                  </Cell>
                  <Cell>{formatDateTime(order.created_at)}</Cell>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
        <Panel title="Recent enquiries">
          {recentEnquiries.length === 0 ? (
            <EmptyState title="No enquiries yet" />
          ) : (
            <Table head={["Name", "Company", "Status", "Received"]}>
              {recentEnquiries.map((enquiry) => (
                <tr key={enquiry.id}>
                  <Cell>
                    <RowLink href={`${home}/enquiries/${enquiry.id}`}>{enquiry.name}</RowLink>
                  </Cell>
                  <Cell>{enquiry.company}</Cell>
                  <Cell>
                    <StatusBadge value={enquiry.status} />
                  </Cell>
                  <Cell>{formatDateTime(enquiry.created_at)}</Cell>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
