"use server";

import { adminAction } from "../guard";
import { unwrap } from "../errors";
import { done, failed, type ActionResult } from "../result";
import { refreshCatalog } from "../revalidate";
import { allServers } from "@/data/servers/source";
import { formText } from "@/lib/auth/schemas";
import { fromBuiltIn, toRow } from "@/lib/catalog-map";
import { CONTACT_SETTINGS, isServerSource, SERVER_SOURCE_KEY } from "@/lib/settings";

export async function saveCatalogSource(_: ActionResult, data: FormData): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const source = formText(data, "source");
    if (!isServerSource(source)) return failed("Choose one of the three options.");

    if (source === "database") {
      const { count, error } = await supabase
        .from("servers")
        .select("id", { count: "exact", head: true })
        .eq("status", "published");
      if (error) return failed("The servers could not be counted. Please try again.");
      if (!count) {
        return failed("No server is published yet, so the catalog page would be empty.");
      }
    }
    if (source === "builtin") {
      unwrap(await supabase.from("site_settings").delete().eq("key", SERVER_SOURCE_KEY));
    } else {
      unwrap(
        await supabase
          .from("site_settings")
          .upsert({ key: SERVER_SOURCE_KEY, value: source, is_public: true }),
      );
    }
    refreshCatalog();
    return done("Saved. The server pages update within a few seconds.");
  });
}

/**
 * Copies the built-in server models into the dashboard. Only missing addresses are added: a
 * server that already exists, edited or not, is never touched, so pressing it again is harmless.
 * The database logs every row it adds in the admin activity log.
 */
export async function importBuiltInServers(): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const rows = allServers.map((server, index) => toRow(fromBuiltIn(server), index));
    const added = unwrap(
      await supabase
        .from("servers")
        .upsert(rows, { onConflict: "slug", ignoreDuplicates: true })
        .select("id"),
    );
    const count = added?.length ?? 0;
    refreshCatalog();
    return done(
      count
        ? `Imported ${count} ${count === 1 ? "server" : "servers"}. Existing entries were not changed.`
        : "Every built-in server is already in the dashboard. Nothing was changed.",
    );
  });
}

export async function saveContactSettings(_: ActionResult, data: FormData): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const changed: { key: string; value: string; is_public: boolean }[] = [];
    const reset: string[] = [];
    const errors: Record<string, string> = {};
    for (const setting of CONTACT_SETTINGS) {
      const value = formText(data, setting.key).trim();
      if (value.length > setting.max)
        errors[setting.key] = `Use at most ${setting.max} characters.`;
      else if (
        setting.key.includes("email") &&
        value &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
      ) {
        errors[setting.key] = "Enter a valid email address.";
      } else if (value && value !== setting.fallback) {
        changed.push({ key: setting.key, value, is_public: true });
      } else reset.push(setting.key);
    }
    if (Object.keys(errors).length) return failed("Please correct the marked fields.", errors);

    if (changed.length) unwrap(await supabase.from("site_settings").upsert(changed));
    if (reset.length) unwrap(await supabase.from("site_settings").delete().in("key", reset));
    return done("Contact details saved.");
  });
}
