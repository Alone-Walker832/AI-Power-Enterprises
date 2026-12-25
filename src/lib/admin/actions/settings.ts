"use server";

import { adminAction } from "../guard";
import { unwrap } from "../errors";
import { done, failed, type ActionResult } from "../result";
import { refreshCatalog } from "../revalidate";
import { formText } from "@/lib/auth/schemas";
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
