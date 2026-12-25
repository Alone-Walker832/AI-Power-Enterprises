import { ShieldCheck, Smartphone } from "lucide-react";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/action-form";
import { RecoveryCodesPanel } from "@/components/admin/admin-forms";
import { inputClass } from "@/components/admin/input-class";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { allServers } from "@/data/servers/source";
import {
  importBuiltInServers,
  saveCatalogSource,
  saveContactSettings,
  saveContentSources,
} from "@/lib/admin/actions/settings";
import { unwrap } from "@/lib/admin/errors";
import { requireAdmin } from "@/lib/admin/guard";
import {
  CONTACT_SETTINGS,
  HOME_SOURCE_KEY,
  LIST_SOURCES,
  SERVER_SOURCE_KEY,
  SERVER_SOURCES,
  SERVICES_SOURCE_KEY,
} from "@/lib/settings";
import { createServiceClient } from "@/lib/supabase/service";

/** Unused recovery codes. The table is readable only with the server key. */
async function remainingCodes(userId: string) {
  const service = createServiceClient();
  if (!service) return null;
  const { count, error } = await service
    .from("mfa_recovery_codes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("used_at", null);
  return error ? null : (count ?? 0);
}

export default async function Page() {
  const { supabase, user } = await requireAdmin();
  const settings = new Map(
    (unwrap(await supabase.from("site_settings").select("key, value")) ?? []).map((row) => [
      row.key as string,
      row.value as unknown,
    ]),
  );
  const published = (
    unwrap(await supabase.from("servers").select("slug").eq("status", "published").limit(1000)) ??
    []
  ).map((row) => row.slug as string);
  // Every status counts: a draft or archived copy is still "already there" and is left alone.
  const existing =
    unwrap(
      await supabase
        .from("servers")
        .select("slug")
        .in(
          "slug",
          allServers.map((server) => server.id),
        ),
    )?.length ?? 0;
  const toImport = allServers.length - existing;
  const source = String(settings.get(SERVER_SOURCE_KEY) ?? "builtin");
  const live = new Set(published);
  const missing = allServers.filter((server) => !live.has(server.id)).length;

  return (
    <>
      <PageHeader title="Settings" />

      <Panel
        title="Server catalog on the website"
        action={<Badge tone="good">Takes effect now</Badge>}
      >
        <p className="mb-3 text-sm text-muted-foreground">
          Published dashboard servers:{" "}
          <strong className="text-foreground">{published.length}</strong>. Built-in models:{" "}
          <strong className="text-foreground">{allServers.length}</strong>.{" "}
          {missing > 0 &&
            `With “Dashboard only”, ${missing} built-in model ${missing === 1 ? "page" : "pages"} would disappear and their links would stop working.`}
        </p>
        <ActionForm action={saveCatalogSource} className="space-y-3">
          <fieldset key={source} className="space-y-2">
            <legend className="sr-only">Source of the server pages</legend>
            {SERVER_SOURCES.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer gap-3 rounded-xl border border-border/70 p-3 has-checked:border-primary has-checked:bg-primary/5"
              >
                <input
                  type="radio"
                  name="source"
                  value={option.value}
                  defaultChecked={source === option.value}
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.help}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <SubmitButton>Save</SubmitButton>
        </ActionForm>
      </Panel>

      <Panel title="Import the built-in servers">
        <p className="mb-3 text-sm text-muted-foreground">
          <strong className="text-foreground">{toImport} missing</strong>,{" "}
          <strong className="text-foreground">{existing} already in the dashboard</strong>. Import
          adds only the missing models, as published. It never changes a server you have edited and
          adds no photos.
        </p>
        <ActionForm action={importBuiltInServers}>
          <SubmitButton disabled={toImport === 0}>
            {toImport === 0 ? "Nothing to import" : `Import ${toImport} missing servers`}
          </SubmitButton>
        </ActionForm>
      </Panel>

      <Panel title="Page content" action={<Badge tone="good">Takes effect now</Badge>}>
        <p className="mb-3 text-sm text-muted-foreground">
          Everything keeps its built-in content until you switch it. An empty list keeps the
          built-in one. Products and blog posts appear as soon as you publish them.
        </p>
        <ActionForm action={saveContentSources} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                name: "services",
                label: "Services page",
                key: SERVICES_SOURCE_KEY,
                database: "Published dashboard services",
              },
              {
                name: "home",
                label: "Home page",
                key: HOME_SOURCE_KEY,
                database: "Built-in page plus dashboard sections",
              },
            ].map((page) => (
              <label key={page.name} className="block text-sm font-medium">
                {page.label}
                <select
                  key={String(settings.get(page.key))}
                  name={page.name}
                  defaultValue={String(settings.get(page.key) ?? "builtin")}
                  className={inputClass}
                >
                  <option value="builtin">Built-in content</option>
                  <option value="database">{page.database}</option>
                </select>
              </label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {LIST_SOURCES.map((list) => (
              <label key={list.name} className="block text-sm font-medium">
                {list.label}
                <select
                  key={String(settings.get(list.key))}
                  name={list.name}
                  defaultValue={String(settings.get(list.key) ?? "builtin")}
                  className={inputClass}
                >
                  <option value="builtin">Built-in list</option>
                  <option value="database">Published dashboard records</option>
                </select>
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Homepage numbers come from Homepage sections whose key starts with “stat-”: the heading
            is the number and the text is its label.
          </p>
          <SubmitButton>Save</SubmitButton>
        </ActionForm>
      </Panel>

      <Panel title="Contact details">
        <p className="mb-3 text-sm text-muted-foreground">
          Shown across the whole website: header, footer, every page, the chat assistant and the
          details search engines read. Empty a field to go back to the built-in value.
        </p>
        <ActionForm action={saveContactSettings} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {CONTACT_SETTINGS.map((setting) => (
              <label key={setting.key} className="block text-sm font-medium">
                {setting.label}
                <input
                  name={setting.key}
                  defaultValue={String(settings.get(setting.key) ?? setting.fallback)}
                  maxLength={setting.max}
                  className={inputClass}
                />
                <FieldError name={setting.key} />
              </label>
            ))}
          </div>
          <SubmitButton>Save contact details</SubmitButton>
        </ActionForm>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Smartphone className="size-4 text-primary" aria-hidden="true" /> Authenticator
            </span>
          }
        >
          <p className="flex gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
            Two-step verification is on. The code is asked for at sign-in and again after 12 hours.
          </p>
        </Panel>
        <Panel title="Recovery codes">
          <RecoveryCodesPanel remaining={await remainingCodes(user.id)} />
        </Panel>
      </div>
    </>
  );
}
