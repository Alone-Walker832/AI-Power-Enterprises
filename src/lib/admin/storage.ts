import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/auth/config";

export function publicImageUrl(bucket: string, path: string) {
  const base = supabaseConfig()?.url.replace(/\/+$/, "") ?? "";
  return `${base}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Removes a record's files: the ones named, plus anything left in its folder by an upload that
 * was never finished. A failure is logged, not thrown: the record change has already happened.
 */
export async function removeFiles(
  supabase: SupabaseClient,
  bucket: string,
  paths: string[],
  folder?: string,
) {
  const all = new Set(paths.filter(Boolean));
  if (folder) {
    const { data } = await supabase.storage.from(bucket).list(folder, { limit: 100 });
    for (const file of data ?? []) all.add(`${folder}/${file.name}`);
  }
  if (!all.size) return true;
  const { error } = await supabase.storage.from(bucket).remove([...all]);
  if (error) console.error(`[admin] files not removed from ${bucket}:`, error.message);
  return !error;
}
