import Link from "next/link";
import { ArrowRight, MapPin, Server, UserRound } from "lucide-react";
import { Notice } from "@/components/dashboard/notice";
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
  const [{ data: profile }, { count: addresses }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", user.id).maybeSingle(),
    supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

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
