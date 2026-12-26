import type { Metadata } from "next";
import { BackLink, PageTitle } from "@/components/dashboard/ui";
import { NewTicketForm } from "@/components/dashboard/support-forms";
import { formatDate } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listLicenses } from "@/lib/dashboard/data.server";
import { listOrders } from "@/lib/orders/data.server";

export const metadata: Metadata = { title: "New ticket | AI Power Enterprises" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; license?: string }>;
}) {
  const { supabase, user } = await requireUser("/dashboard/support/new");
  const [query, orders, licenses] = await Promise.all([
    searchParams,
    listOrders(supabase, user.id),
    listLicenses(supabase, user.id),
  ]);
  // Only the customer's own order or license can be preselected.
  const order = orders.find((row) => row.order_number === query.order)?.order_number ?? "";
  const license = licenses.find((row) => row.id === query.license)?.id ?? "";

  return (
    <div className="space-y-5">
      <BackLink href="/dashboard/support">Support</BackLink>
      <PageTitle title="New ticket" intro="Tell us what is wrong and our team will reply here." />
      <section className="surface-card p-5 sm:p-6">
        <NewTicketForm
          order={order}
          license={license}
          orders={orders.map((row) => ({
            value: row.order_number,
            label: row.order_number,
          }))}
          licenses={licenses.map((row) => ({
            value: row.id,
            label: row.expires_on
              ? `${row.product_name} (until ${formatDate(row.expires_on)})`
              : row.product_name,
          }))}
        />
      </section>
    </div>
  );
}
