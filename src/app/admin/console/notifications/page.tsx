import { Cell, EmptyState, PageHeader, Panel, RowLink, Badge, Table } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { markUpdatesRead } from "@/lib/admin/actions/operations";
import { unwrap } from "@/lib/admin/errors";
import { formatDateTime } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/guard";
import { contactName, contactsById } from "@/lib/admin/queries";
import { noticeTarget } from "@/lib/dashboard/shared";

const COLUMNS = "id, user_id, title, body, read_at, created_at, order_id, ticket_id, license_id";

export default async function Page() {
  const { home, supabase, user } = await requireAdmin();
  const [mine, sent] = await Promise.all([
    supabase
      .from("notifications")
      .select(COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("notifications")
      .select(COLUMNS)
      .neq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]).then((results) => results.map((result) => unwrap(result) ?? []));
  const people = await contactsById(
    supabase,
    sent!.map((notice) => notice.user_id),
  );
  const unread = mine!.filter((notice) => !notice.read_at).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        description="In-app notices. No email or SMS is sent by this website."
      >
        {unread > 0 && (
          <form action={markUpdatesRead}>
            <Button type="submit" variant="outline" className="h-10 rounded-xl">
              Mark mine as read
            </Button>
          </form>
        )}
      </PageHeader>

      <Panel title="For you">
        {mine!.length === 0 ? (
          <EmptyState title="Nothing yet">New orders and tickets appear here.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {mine!.map((notice) => {
              const target = noticeTarget(notice);
              return (
                <li key={notice.id} className="rounded-xl border border-border/60 p-3 text-sm">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {target ? (
                      <RowLink href={`${home}/${target}`}>{notice.title}</RowLink>
                    ) : (
                      notice.title
                    )}
                    {!notice.read_at && <Badge tone="info">New</Badge>}
                  </p>
                  {notice.body && <p>{notice.body}</p>}
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(notice.created_at)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="Recently sent to customers">
        {sent!.length === 0 ? (
          <EmptyState title="Nothing sent yet" />
        ) : (
          <Table head={["Notice", "Customer", "Read", "Sent"]}>
            {sent!.map((notice) => {
              const target = noticeTarget(notice);
              return (
                <tr key={notice.id}>
                  <Cell>
                    {target ? (
                      <RowLink href={`${home}/${target}`}>{notice.title}</RowLink>
                    ) : (
                      notice.title
                    )}
                  </Cell>
                  <Cell>
                    <RowLink href={`${home}/customers/${notice.user_id}`}>
                      {contactName(people.get(notice.user_id))}
                    </RowLink>
                  </Cell>
                  <Cell>{notice.read_at ? "Yes" : "No"}</Cell>
                  <Cell>{formatDateTime(notice.created_at)}</Cell>
                </tr>
              );
            })}
          </Table>
        )}
      </Panel>
    </>
  );
}
