import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/guard";
import { RESOURCES } from "@/lib/admin/resources";

const CONTENT = ["blog", "partners", "clients", "faqs", "sections"] as const;

export default async function Page() {
  const { home, supabase } = await requireAdmin();
  const counts = await Promise.all(
    CONTENT.map(async (key) => {
      const { count } = await supabase
        .from(RESOURCES[key].table)
        .select("id", { count: "exact", head: true });
      return count ?? 0;
    }),
  );
  return (
    <>
      <PageHeader title="Content" description="Text and listings of the website." />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CONTENT.map((key, index) => (
          <li key={key}>
            <Link
              href={`${home}/${key}`}
              prefetch={false}
              className="block h-full rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/50"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display font-bold">{RESOURCES[key].plural}</span>
                <span className="font-display text-xl font-bold text-primary">{counts[index]}</span>
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {RESOURCES[key].description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
