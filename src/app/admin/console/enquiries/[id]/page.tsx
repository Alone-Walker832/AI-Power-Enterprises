import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { ContactButtons } from "@/components/admin/contact-buttons";
import { inputClass, textareaClass } from "@/components/admin/input-class";
import { PageHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { updateEnquiry } from "@/lib/admin/actions/operations";
import { unwrap } from "@/lib/admin/errors";
import { formatDateTime, label } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { isUuid } from "@/lib/admin/text";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { home, supabase } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const enquiry = unwrap(
    await supabase.from("contact_requests").select("*").eq("id", id).maybeSingle(),
  );
  if (!enquiry) notFound();

  return (
    <>
      <PageHeader
        title={enquiry.name}
        description={`Received ${formatDateTime(enquiry.created_at)} from the ${enquiry.source}`}
        back={{ href: `${home}/enquiries`, label: "Enquiries" }}
      >
        <StatusBadge value={enquiry.status} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Message">
          <dl className="mb-4 space-y-1.5 text-sm">
            {[
              ["Company", enquiry.company],
              ["Email", enquiry.email],
              ["Phone", enquiry.phone],
              ["Priority", enquiry.priority],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="text-right font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="rounded-xl bg-muted/50 p-3 text-sm whitespace-pre-wrap">
            {enquiry.message}
          </p>
          <div className="mt-4">
            <ContactButtons
              phone={enquiry.phone}
              email={enquiry.email}
              subject="Your enquiry to AI Power Enterprises"
              message={`Assalam o Alaikum ${enquiry.name}, thank you for contacting AI Power Enterprises.`}
            />
          </div>
        </Panel>

        <Panel title="Follow-up">
          <ActionForm action={updateEnquiry.bind(null, id)} className="space-y-3">
            <label className="block text-sm font-medium">
              Status
              <select
                key={enquiry.status}
                name="status"
                defaultValue={enquiry.status}
                className={inputClass}
              >
                {["new", "in_progress", "closed", "spam"].map((value) => (
                  <option key={value} value={value}>
                    {label(value)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Note for your team
              <textarea
                key={enquiry.updated_at}
                name="admin_note"
                rows={5}
                maxLength={4000}
                defaultValue={enquiry.admin_note ?? ""}
                className={textareaClass}
              />
            </label>
            <SubmitButton>Save</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
