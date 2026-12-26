import Form from "next/form";
import { notFound } from "next/navigation";
import { inputClass } from "@/components/admin/input-class";
import { RecordForm } from "@/components/admin/record-form";
import { PageHeader, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { allServers } from "@/data/servers/source";
import { saveRecord } from "@/lib/admin/actions/records";
import { requireAdmin } from "@/lib/admin/guard";
import { formValues, readQuery, withOptions, type SearchParams } from "@/lib/admin/queries";
import { getResource } from "@/lib/admin/resources";
import { isUuid } from "@/lib/admin/text";
import { fromBuiltIn } from "@/lib/catalog-map";

/** A built-in model as a starting point, so its details need not be typed again. */
function prefill(slug: string | undefined): Record<string, unknown> | null {
  const source = allServers.find((server) => server.id === slug);
  if (!source) return null;
  const server = fromBuiltIn(source);
  return {
    brand: server.brand,
    model: server.model,
    short_model: server.shortModel,
    slug: server.slug,
    generation: server.generation,
    generation_year: server.generationYear,
    form_factor: server.formFactor,
    category: server.category,
    tagline: server.tagline,
    description: server.description,
    cpu: server.cpu,
    sockets: server.sockets,
    ram: server.ram,
    dimm_slots: server.dimmSlots,
    storage: server.storage,
    idrac: server.idrac,
    specs: server.specs,
    highlights: server.highlights,
    use_cases: server.useCases,
    featured: server.featured,
    status: "draft",
    sort_order: allServers.indexOf(source),
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: SearchParams;
}) {
  const { home, supabase } = await requireAdmin();
  const resource = getResource((await params).resource);
  if (!resource) notFound();
  const query = await readQuery(searchParams);
  const sections = await withOptions(supabase, resource.sections);
  const back = `${home}/${resource.listPath ?? resource.key}`;

  const from = resource.key === "servers" ? prefill(query["from"]) : null;
  const initial = formValues(sections, null);
  if (from) Object.assign(initial, formValues(sections, from));
  const customer = query["customer"];
  if (resource.key === "licenses" && isUuid(customer)) initial["user_id"] = customer;
  const order = query["order"];
  if (resource.key === "licenses" && isUuid(order)) initial["order_id"] = order;

  let picker = null;
  if (resource.key === "servers") {
    const { data } = await supabase.from("servers").select("slug");
    const taken = new Set((data ?? []).map((row) => row.slug as string));
    const left = allServers.filter((server) => !taken.has(server.id));
    picker = left.length > 0 && (
      <Panel title="Start from a built-in model">
        <p className="mb-3 text-sm text-muted-foreground">
          {left.length} of the {allServers.length} built-in models are not in the dashboard yet.
          Choosing one fills the form; nothing is saved until you press Create.
        </p>
        <Form action={`${home}/servers/new`} prefetch={false} className="flex flex-wrap gap-2">
          <label className="min-w-64 flex-1">
            <span className="sr-only">Built-in model</span>
            <select
              name="from"
              key={query["from"] ?? ""}
              defaultValue={query["from"] ?? ""}
              className={inputClass}
            >
              <option value="">Choose a model…</option>
              {left.map((server) => (
                <option key={server.id} value={server.id}>
                  {server.model}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="secondary" className="h-10 rounded-xl">
            Fill the form
          </Button>
        </Form>
      </Panel>
    );
  }

  return (
    <>
      <PageHeader
        title={`New ${resource.singular.toLowerCase()}`}
        description={
          resource.bucket ? "Images can be added after the first save." : resource.description
        }
        back={{ href: back, label: resource.plural }}
      />
      {picker}
      <RecordForm
        key={from ? query["from"] : "blank"}
        action={saveRecord.bind(null, resource.key, null)}
        sections={sections}
        initial={initial}
        submitLabel={`Create ${resource.singular.toLowerCase()}`}
      />
    </>
  );
}
