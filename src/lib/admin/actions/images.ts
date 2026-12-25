"use server";

/**
 * Photos. The file goes from the browser straight to storage with a one-time signed address
 * (a server action could not carry it: Vercel limits a request to 4.5 MB). The server decides the
 * file's name before the upload, and checks its real content afterwards.
 */
import { randomUUID } from "node:crypto";
import { adminAction, type AdminContext } from "../guard";
import { DbError, unwrap } from "../errors";
import {
  IMAGE_MAX_BYTES,
  IMAGE_TYPES,
  IMAGES_PER_ITEM,
  imageProblem,
  sniffImage,
} from "../image-rules.ts";
import type { ImageType } from "../image-rules.ts";
import { getResource, type Resource } from "../resources";
import { done, failed, type ActionResult } from "../result";
import { refreshPublic } from "../revalidate";
import { removeFiles } from "../storage";
import { isUuid } from "../text.ts";
import { supabaseConfig } from "@/lib/auth/config";

export interface UploadTicket extends ActionResult {
  upload?: { url: string; path: string; headers: Record<string, string> };
}

const UNKNOWN = "That request was not understood. Reload the page and try again.";
type Row = Record<string, unknown>;

/** The resource and the record it names, or null when either is not real. */
async function target({ supabase }: AdminContext, key: unknown, recordId: unknown) {
  const resource = getResource(key);
  if (!resource?.bucket || !isUuid(recordId)) return null;
  const row = unwrap(
    await supabase.from(resource.table).select("*").eq("id", recordId).maybeSingle(),
  ) as Row | null;
  return row ? { resource, bucket: resource.bucket, row, id: recordId } : null;
}

async function imageCount({ supabase }: AdminContext, resource: Resource, id: string) {
  const { table, parent } = resource.gallery!;
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(parent, id);
  if (error) throw new DbError(error);
  return count ?? 0;
}

export async function prepareUpload(
  key: string,
  recordId: string,
  file: { type: string; size: number },
): Promise<UploadTicket> {
  return adminAction<UploadTicket>(async (context) => {
    const found = await target(context, key, recordId);
    if (!found) return failed(UNKNOWN);
    const problem = imageProblem(file?.type, file?.size);
    if (problem) return failed(problem);
    if (
      found.resource.gallery &&
      (await imageCount(context, found.resource, found.id)) >= IMAGES_PER_ITEM
    ) {
      return failed(`Each item can have at most ${IMAGES_PER_ITEM} photos.`);
    }

    const path = `${found.id}/${randomUUID()}.${IMAGE_TYPES[file.type as ImageType]}`;
    const { data, error } = await context.supabase.storage
      .from(found.bucket)
      .createSignedUploadUrl(path);
    if (error || !data) {
      console.error("[admin] upload address not issued:", error?.message);
      return failed("The upload could not be started. Please try again.");
    }
    // The public key only identifies the project to Supabase; the signed address is the permission.
    const anonKey = supabaseConfig()!.anonKey;
    return {
      status: "success",
      upload: {
        url: data.signedUrl,
        path,
        headers: { apikey: anonKey, authorization: `Bearer ${anonKey}`, "x-upsert": "false" },
      },
    };
  });
}

export async function finishUpload(
  key: string,
  recordId: string,
  path: string,
  alt: string,
): Promise<ActionResult> {
  return adminAction(async (context) => {
    const found = await target(context, key, recordId);
    const extensions = Object.values(IMAGE_TYPES).join("|");
    const expected = new RegExp(`^${recordId}/[0-9a-f-]{36}\\.(${extensions})$`);
    if (!found || typeof path !== "string" || !expected.test(path)) return failed(UNKNOWN);
    const { supabase } = context;
    const { resource, bucket, row, id } = found;
    const discard = () => removeFiles(supabase, bucket, [path]);

    const { data: file, error } = await supabase.storage.from(bucket).download(path);
    if (error || !file) return failed("The upload did not arrive. Please try again.");
    const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    const type = sniffImage(head);
    if (file.size > IMAGE_MAX_BYTES || !type || !path.endsWith(`.${IMAGE_TYPES[type]}`)) {
      await discard();
      return failed("That file is not a valid JPEG, PNG, WebP or AVIF image of up to 5 MB.");
    }
    const description = String(alt ?? "")
      .trim()
      .slice(0, 200);

    try {
      if (resource.gallery) {
        const { table, parent } = resource.gallery;
        const last = unwrap(
          await supabase
            .from(table)
            .select("sort_order")
            .eq(parent, id)
            .order("sort_order", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ) as { sort_order: number } | null;
        unwrap(
          await supabase.from(table).insert({
            [parent]: id,
            path,
            alt: description,
            sort_order: (last?.sort_order ?? -1) + 1,
          }),
        );
      } else {
        const { column, altColumn } = resource.cover!;
        unwrap(
          await supabase
            .from(resource.table)
            .update({ [column]: path, ...(altColumn && { [altColumn]: description || null }) })
            .eq("id", id),
        );
        const previous = String(row[column] ?? "");
        if (previous && previous !== path) await removeFiles(supabase, bucket, [previous]);
      }
    } catch (failure) {
      await discard();
      throw failure;
    }
    refreshPublic(resource, row);
    return done("Image uploaded.");
  });
}

export async function removeImage(
  key: string,
  recordId: string,
  imageId: string | null,
): Promise<ActionResult> {
  return adminAction(async (context) => {
    const found = await target(context, key, recordId);
    if (!found) return failed(UNKNOWN);
    const { supabase } = context;
    const { resource, bucket, row, id } = found;
    let path = "";
    if (resource.gallery) {
      if (!isUuid(imageId)) return failed(UNKNOWN);
      const removed = unwrap(
        await supabase
          .from(resource.gallery.table)
          .delete()
          .eq("id", imageId)
          .eq(resource.gallery.parent, id)
          .select("path"),
      );
      if (!removed?.length) return failed("That photo is already gone.");
      path = removed[0]!.path as string;
    } else {
      const { column, altColumn } = resource.cover!;
      path = String(row[column] ?? "");
      unwrap(
        await supabase
          .from(resource.table)
          .update({ [column]: null, ...(altColumn && { [altColumn]: null }) })
          .eq("id", id),
      );
    }
    const gone = await removeFiles(supabase, bucket, [path]);
    refreshPublic(resource, row);
    return gone
      ? done("Image removed.")
      : failed("Removed from the record, but the file is still in storage.");
  });
}

export async function setImageAlt(
  key: string,
  recordId: string,
  imageId: string | null,
  alt: string,
): Promise<ActionResult> {
  return adminAction(async (context) => {
    const found = await target(context, key, recordId);
    if (!found) return failed(UNKNOWN);
    const { resource, row, id } = found;
    const description = String(alt ?? "")
      .trim()
      .slice(0, 200);
    if (resource.gallery) {
      if (!isUuid(imageId)) return failed(UNKNOWN);
      unwrap(
        await context.supabase
          .from(resource.gallery.table)
          .update({ alt: description })
          .eq("id", imageId)
          .eq(resource.gallery.parent, id),
      );
    } else if (resource.cover?.altColumn) {
      unwrap(
        await context.supabase
          .from(resource.table)
          .update({ [resource.cover.altColumn]: description || null })
          .eq("id", id),
      );
    } else return failed(UNKNOWN);
    refreshPublic(resource, row);
    return done("Description saved.");
  });
}

export async function reorderImages(
  key: string,
  recordId: string,
  imageIds: string[],
): Promise<ActionResult> {
  return adminAction(async (context) => {
    const found = await target(context, key, recordId);
    if (!found?.resource.gallery || !Array.isArray(imageIds) || imageIds.length > 100) {
      return failed(UNKNOWN);
    }
    if (!imageIds.every(isUuid)) return failed(UNKNOWN);
    unwrap(
      await context.supabase.rpc("admin_reorder_images", {
        p_kind: found.resource.stock,
        p_parent: found.id,
        p_ids: imageIds,
      }),
    );
    refreshPublic(found.resource, found.row);
    return done("Photo order saved.");
  });
}
