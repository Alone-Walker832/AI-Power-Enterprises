/** Who a license belongs to, and how to remind them about its end date. */
import { BellRing } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ContactButtons } from "@/components/admin/contact-buttons";
import { Panel, RowLink, StatusBadge } from "@/components/admin/ui";
import { sendExpiryReminders } from "@/lib/admin/actions/support";
import { unwrap } from "@/lib/admin/errors";
import { formatDate, licenseState } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { contactName, contactsById } from "@/lib/admin/queries";
import { renewalMessage } from "@/lib/dashboard/shared";

export async function LicenseContact({
  home,
  license,
}: {
  home: string;
  license: Record<string, unknown>;
}) {
  const { supabase } = await requireAdmin();
  const userId = String(license["user_id"]);
  const orderId = license["order_id"] ? String(license["order_id"]) : null;
  const [people, order] = await Promise.all([
    contactsById(supabase, [userId]),
    orderId
      ? supabase.from("orders").select("order_number").eq("id", orderId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  const contact = people.get(userId);
  const name = contactName(contact);
  const product = String(license["product_name"]);
  const expires = license["expires_on"] ? String(license["expires_on"]) : null;
  const state = licenseState(String(license["status"]), expires);
  const due = state === "expiring" || state === "expired";
  const orderNumber = unwrap(order)?.order_number;

  return (
    <Panel title="Contact client" action={<StatusBadge value={state} />}>
      <p className="mb-3 text-sm">
        <RowLink href={`${home}/customers/${userId}`}>{name}</RowLink>
        {orderNumber && (
          <>
            {" · "}
            <RowLink href={`${home}/orders/${orderId}`}>{orderNumber}</RowLink>
          </>
        )}
        {expires && <span className="text-muted-foreground"> · ends {formatDate(expires)}</span>}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <ContactButtons
          phone={contact?.phone}
          email={contact?.email}
          subject={`Renewal: ${product}`}
          message={renewalMessage(name, product, state, expires ? formatDate(expires) : null)}
        />
        {due && (
          <ConfirmButton
            action={sendExpiryReminders.bind(null, String(license["id"]))}
            title="Send an in-app reminder?"
            description="The customer sees it under Notifications in their account. No email or message is sent."
            confirmLabel="Send reminder"
            variant="outline"
            size="sm"
            className="rounded-lg"
          >
            <BellRing aria-hidden="true" /> Send reminder
          </ConfirmButton>
        )}
      </div>
    </Panel>
  );
}
