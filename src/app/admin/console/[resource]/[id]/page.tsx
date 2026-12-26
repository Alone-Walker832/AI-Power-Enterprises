import { notFound } from "next/navigation";
import { Archive, ExternalLink, Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Flash } from "@/components/admin/flash";
import { ImageManager, type StoredImage } from "@/components/admin/image-manager";
import { LicenseContact } from "@/components/admin/license-contact";
import { RecordForm } from "@/components/admin/record-form";
import { PageHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { archiveRecord, deleteRecord, saveRecord } from "@/lib/admin/actions/records";
import { unwrap } from "@/lib/admin/errors";
import { requireAdmin } from "@/lib/admin/guard";
import { formValues, readQuery, withOptions, type SearchParams } from "@/lib/admin/queries";
import { getResource } from "@/lib/admin/resources";
import { publicImageUrl } from "@/lib/admin/storage";
import { isUuid } from "@/lib/admin/text";

type Row = Record<string, unknown>;

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string; id: string }>;
  searchParams: SearchParams;
}) {
  const { home, supabase } = await requireAdmin();
  const { resource: key, id } = await params;
  const resource = getResource(key);
  if (!resource || !isUuid(id)) notFound();
  const row = unwrap(
    await supabase.from(resource.table).select("*").eq("id", id).maybeSingle(),
  ) as Row | null;
  if (!row) notFound();

  const query = await readQuery(searchParams);
  const sections = await withOptions(supabase, resource.sections, id);
  const title = String(row[resource.titleColumn]);
  const singular = resource.singular.toLowerCase();

  let images: StoredImage[] = [];
  if (resource.gallery && resource.bucket) {
    const rows = unwrap(
      await supabase
        .from(resource.gallery.table)
        .select("id, path, alt")
        .eq(resource.gallery.parent, id)
        .order("sort_order")
        .order("created_at"),
    ) as { id: string; path: string; alt: string }[];
    images = rows.map((image) => ({
      id: image.id,
      alt: image.alt,
      url: publicImageUrl(resource.bucket!, image.path),
    }));
  } else if (resource.cover && resource.bucket && row[resource.cover.column]) {
    images = [
      {
        id: null,
        alt: resource.cover.altColumn ? String(row[resource.cover.altColumn] ?? "") : "",
        url: publicImageUrl(resource.bucket, String(row[resource.cover.column])),
      },
    ];
  }

  const onWebsite = resource.key === "servers" && row["status"] === "published";

  return (
    <>
      <Flash notice={query["notice"]} />
      <PageHeader
        title={title}
        description={row["status"] ? <StatusBadge value={String(row["status"])} /> : undefined}
        back={{ href: `${home}/${resource.listPath ?? resource.key}`, label: resource.plural }}
      >
        {onWebsite && (
          <Button asChild variant="outline" className="h-10 rounded-xl">
            <a href={`/servers/${String(row["slug"])}`} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" /> View page
            </a>
          </Button>
        )}
        {resource.archivable && row["status"] !== "archived" && (
          <ConfirmButton
            action={archiveRecord.bind(null, resource.key, id)}
            title={`Archive this ${singular}?`}
            description="It is hidden from the website but kept, together with everything filed under it."
            confirmLabel="Archive"
            variant="outline"
            className="h-10 rounded-xl"
          >
            <Archive aria-hidden="true" /> Archive
          </ConfirmButton>
        )}
        <ConfirmButton
          action={deleteRecord.bind(null, resource.key, id)}
          title={`Delete this ${singular}?`}
          description={
            resource.key === "coupons"
              ? `“${title}” is removed permanently. To stop it instead, switch off Active.`
              : `“${title}” and its images are removed permanently. To hide it instead, set its status to Archived.`
          }
          confirmLabel={`Delete ${singular}`}
          destructive
          variant="destructive"
          className="h-10 rounded-xl"
        >
          <Trash2 aria-hidden="true" /> Delete
        </ConfirmButton>
      </PageHeader>

      {resource.key === "licenses" && <LicenseContact home={home} license={row} />}

      {resource.bucket && (
        <Panel title={resource.gallery ? "Photos" : resource.cover!.label}>
          <ImageManager
            resource={resource.key}
            recordId={id}
            images={images}
            single={!resource.gallery}
            altEditable={Boolean(resource.gallery || resource.cover?.altColumn)}
          />
        </Panel>
      )}

      <RecordForm
        key={id}
        action={saveRecord.bind(null, resource.key, id)}
        sections={sections}
        initial={formValues(sections, row)}
        version={String(row["updated_at"])}
        submitLabel="Save changes"
      />
    </>
  );
}
