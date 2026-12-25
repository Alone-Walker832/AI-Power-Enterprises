"use server";

import { adminAction } from "../guard";
import { unwrap } from "../errors";
import { done, failed, type ActionResult } from "../result";
import { refreshCatalog, refreshContent } from "../revalidate";
import { revalidatePath } from "next/cache";
import { allServers } from "@/data/servers/source";
import { formText } from "@/lib/auth/schemas";
import { fromBuiltIn, toRow } from "@/lib/catalog-map";
import {
  CONTACT_SETTINGS,
  HOME_SOURCE_KEY,
  LIST_SOURCES,
  isContentSource,
  isServerSource,
  SERVER_SOURCE_KEY,
  SERVICES_SOURCE_KEY,
} from "@/lib/settings";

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

export async function saveContentSources(_: ActionResult, data: FormData): Promise<ActionResult> {
  return adminAction(async ({ supabase }) => {
    const services = formText(data, "services");
    const home = formText(data, "home");
    if (!isContentSource(services) || !isContentSource(home)) {
      return failed("Choose one option for each page.");
    }
    if (services === "database") {
      const { count, error } = await supabase
        .from("services")
        .select("id", { count: "exact", head: true })
        .eq("status", "published");
      if (error) return failed("The services could not be counted. Please try again.");
      if (!count) return failed("No service is published yet, so there would be nothing to show.");
    }
    const lists = LIST_SOURCES.map(({ key, name }) => [key, formText(data, name)] as const);
    if (lists.some(([, value]) => !isContentSource(value))) {
      return failed("Choose one option for each list.");
    }
    for (const [key, value] of [
      [SERVICES_SOURCE_KEY, services],
      [HOME_SOURCE_KEY, home],
      ...lists,
    ] as const) {
      unwrap(
        value === "builtin"
          ? await supabase.from("site_settings").delete().eq("key", key)
          : await supabase.from("site_settings").upsert({ key, value, is_public: true }),
      );
    }
    refreshContent();
    // Partners and FAQs appear on many pages.
    revalidatePath("/", "layout");
    return done("Saved. The pages update within a few seconds.");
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
    refreshContent();
    // The header and footer are on every page.
    revalidatePath("/", "layout");
    return done("Contact details saved.");
  });
}
