import { Bell, CheckCheck } from "lucide-react";
import type { Metadata } from "next";
import { markAllNoticesRead, openNotice, setNoticeRead } from "@/app/dashboard/actions";
import { EmptyState } from "@/components/content/empty-state";
import { ActionButton } from "@/components/dashboard/action-button";
import { PageTitle } from "@/components/dashboard/ui";
import { formatDateTime } from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/session";
import { listNotices } from "@/lib/dashboard/data.server";
import { accountLink } from "@/lib/dashboard/shared";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Notifications | AI Power Enterprises" };

export default async function Page() {
  const { supabase, user } = await requireUser("/dashboard/notifications");
  const notices = await listNotices(supabase, user.id);
  const unread = notices.filter((notice) => !notice.read_at).length;

  return (
    <div className="space-y-5">
      <PageTitle title="Notifications" intro={unread ? `${unread} unread` : "You are up to date."}>
        {unread > 0 && (
          <ActionButton variant="outline" className="h-11 rounded-xl" action={markAllNoticesRead}>
            <CheckCheck aria-hidden="true" /> Mark all as read
          </ActionButton>
        )}
      </PageTitle>
      {notices.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet">
          Order updates, ticket replies and license reminders appear here.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {notices.map((notice) => {
            const content = (
              <>
                <span className="flex items-center gap-2 font-semibold break-words">
                  {!notice.read_at && (
                    <>
                      <span
                        className="size-2 shrink-0 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                      <span className="sr-only">Unread:</span>
                    </>
                  )}
                  {notice.title}
                </span>
                {notice.body && <span className="block text-sm break-words">{notice.body}</span>}
                <span className="block text-xs text-muted-foreground">
                  {formatDateTime(notice.created_at)}
                </span>
              </>
            );
            return (
              <li
                key={notice.id}
                className={cn(
                  "surface-card flex flex-wrap items-center justify-between gap-3 p-4",
                  !notice.read_at && "border-primary/50 bg-primary/5",
                )}
              >
                {accountLink(notice.link) ? (
                  <form action={openNotice.bind(null, notice.id)} className="min-w-0 flex-1">
                    <button type="submit" className="block w-full rounded-lg text-left">
                      {content}
                    </button>
                  </form>
                ) : (
                  <div className="min-w-0 flex-1">{content}</div>
                )}
                <ActionButton
                  variant="ghost"
                  size="sm"
                  action={setNoticeRead.bind(null, notice.id, !notice.read_at)}
                >
                  {notice.read_at ? "Mark unread" : "Mark read"}
                </ActionButton>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
