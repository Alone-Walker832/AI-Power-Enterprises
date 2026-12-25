"use server";

/** Create, change, archive and delete for every content type in the resource registry. */
import { redirect } from "next/navigation";
import { adminAction, type AdminContext } from "../guard";
import { DbError, dbMessage, unwrap } from "../errors";
import { parseFields } from "../fields.ts";
import { allFields, getResource, listHref, type Resource } from "../resources";
import { done, failed, type ActionResult } from "../result";
import { refreshPublic } from "../revalidate";
import { removeFiles } from "../storage";
import { isUuid } from "../text.ts";

type Row = Record<string, unknown>;

const CHANGED =
  "This was changed or removed while you were editing. Reload the page to see the latest, then save again.";
const UNKNOWN = "That request was not understood. Reload the page and try again.";

/** Fills in what a form does not carry. */
async function prepare(resource: Resource, values: Row, context: AdminContext): Promise<Row> {
  if (resource.key === "servers") {
    values["short_model"] ??= String(values["model"]).replace(
      /^(Dell PowerEdge|HPE ProLiant)\s+/i,
      "",
    );
  }
  if (resource.key === "blog" && values["status"] === "published") {
    values["published_at"] ??= new Date().toISOString();
  }
  if (resource.key === "sections") values["data"] ??= {};
  return values;
}

/** The home page row that sections hang from. Created the first time a section is added. */
async function homePageId({ supabase }: AdminContext) {
  const find = () => supabase.from("pages").select("id").eq("slug", "/").maybeSingle();
  const existing = unwrap(await find());
  if (existing) return existing.id as string;
  const { error } = await supabase.from("pages").insert({ slug: "/", title: "Home" });
  // 23505: someone else added it a moment ago.
  if (error && error.code !== "23505") throw new DbError(error);
  return unwrap(await find())!.id as string;
}

export async function saveRecord(
  key: string,
  id: string | null,
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  return adminAction(async (context) => {
    const resource = getResource(key);
    if (!resource || (id !== null && !isUuid(id))) return failed(UNKNOWN);

    const parsed = parseFields(allFields(resource), data);
    if (Object.keys(parsed.errors).length) {
      return failed("Please correct the marked fields.", parsed.errors);
    }
    const values = await prepare(resource, parsed.values, context);
    const { supabase } = context;

    // Stock goes through the ledger, never straight into the row.
    const stock = resource.stock ? (values["stock"] as number | null) : undefined;
    delete values["stock"];

    let row: Row;
    if (id) {
      const version = data.get("_version");
      if (typeof version !== "string" || !version) return failed(UNKNOWN);
      const updated = unwrap(
        await supabase
          .from(resource.table)
          .update(values)
          .eq("id", id)
          .eq("updated_at", version)
          .select("*"),
      );
      if (!updated?.length) return failed(CHANGED);
      row = updated[0] as Row;
    } else {
      if (resource.key === "sections") values["page_id"] = await homePageId(context);
      row = unwrap(await supabase.from(resource.table).insert(values).select("*").single()) as Row;
    }

    let stockProblem: string | null = null;
    if (resource.stock) {
      const { error } = await supabase.rpc("admin_set_stock", {
        p_type: resource.stock,
        p_id: row["id"],
        p_target: stock,
        p_note: id ? "Changed in the edit form" : "Opening stock",
      });
      if (error) stockProblem = dbMessage(error);
    }

    refreshPublic(resource, row);
    if (!id) redirect(`${context.home}/${resource.key}/${row["id"]}?notice=created`);
    return stockProblem
      ? failed(`Saved, but the stock was not changed. ${stockProblem}`)
      : done(`${resource.singular} saved.`);
  });
}

export async function archiveRecord(key: string, id: string): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const resource = getResource(key);
    if (!resource?.archivable || !isUuid(id)) return failed(UNKNOWN);
    const rows = unwrap(
      await supabase.from(resource.table).update({ status: "archived" }).eq("id", id).select("*"),
    );
    if (!rows?.length) return failed("That record no longer exists.");
    refreshPublic(resource, rows[0] as Row);
    return done(`${resource.singular} archived. It is hidden from the website.`);
  });
}

export async function deleteRecord(key: string, id: string): Promise<ActionResult> {
  return adminAction(async (context) => {
    const resource = getResource(key);
    if (!resource || !isUuid(id)) return failed(UNKNOWN);
    const { supabase } = context;

    // Read the file names before the rows that hold them are removed.
    let paths: string[] = [];
    if (resource.gallery) {
      const images = unwrap(
        await supabase.from(resource.gallery.table).select("path").eq(resource.gallery.parent, id),
      );
      paths = (images ?? []).map((image) => image.path as string);
    }

    const removed = unwrap(await supabase.from(resource.table).delete().eq("id", id).select("*"));
    if (!removed?.length) return failed("That record no longer exists.");
    const row = removed[0] as Row;

    if (resource.bucket) {
      if (resource.cover) paths.push(String(row[resource.cover.column] ?? ""));
      await removeFiles(supabase, resource.bucket, paths, id);
    }
    refreshPublic(resource, row);
    redirect(`${listHref(context.home, resource)}?notice=deleted`);
  });
}
