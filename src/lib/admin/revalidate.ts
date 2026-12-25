import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog-tag";
import type { Resource } from "./resources";

/**
 * Refreshes the public pages that show a record, so a change appears without a new deployment.
 * Only callable from a server action.
 */
export function refreshPublic(resource: Resource, row: Record<string, unknown>) {
  if (resource.key === "servers" || resource.key === "categories") {
    refreshCatalog();
  }
  for (const path of resource.publicPaths(row)) revalidatePath(path);
}

export function refreshCatalog() {
  updateTag(CATALOG_TAG);
  revalidatePath("/servers");
  // Every model page: an old address must stop answering after a slug or status change.
  revalidatePath("/(site)/servers/[slug]", "page");
}
