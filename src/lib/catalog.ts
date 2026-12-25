/**
 * Server catalog data access. Components only ever see `CatalogServer`.
 *
 * The owner chooses the source in the dashboard: the models built into the site (the default, so
 * nothing changes until then), those plus the database, or the database alone. Database reads are
 * cached and refreshed by the dashboard after every change.
 */
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { allServers } from "@/data/servers/source";
import { publicImageUrl } from "@/lib/admin/storage";
import { supabaseConfig } from "@/lib/auth/config";
import { isServerSource, SERVER_SOURCE_KEY, type ServerSource } from "@/lib/settings";
import { CATALOG_TAG } from "./catalog-tag";
import {
  fromBuiltIn,
  fromRow,
  mergeCatalog,
  type CatalogServer,
  type ServerRow,
} from "./catalog-map";

export type { CatalogServer, ServerImage, ServerSpec } from "./catalog-map";

const builtIn = allServers.map(fromBuiltIn);

// The database has never been set up: there is nothing to read, which is not an outage.
const NOT_SET_UP = new Set(["42P01", "PGRST205"]);

const readDatabase = unstable_cache(
  async (): Promise<{ source: ServerSource; rows: ServerRow[] }> => {
    const config = supabaseConfig()!;
    // The public key: a visitor's rights, so only published rows can ever come back.
    const supabase = createClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8_000) }),
      },
    });
    const setting = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", SERVER_SOURCE_KEY)
      .maybeSingle();
    if (setting.error)
      throw Object.assign(new Error(setting.error.message), { code: setting.error.code });
    const source = isServerSource(setting.data?.value) ? setting.data.value : "builtin";
    if (source === "builtin") return { source, rows: [] };

    const servers = await supabase
      .from("servers")
      .select("*, server_images(path, alt, sort_order)")
      .eq("status", "published")
      .order("sort_order")
      .order("model");
    if (servers.error)
      throw Object.assign(new Error(servers.error.message), { code: servers.error.code });
    return { source, rows: servers.data as ServerRow[] };
  },
  ["server-catalog"],
  { tags: [CATALOG_TAG], revalidate: 300 },
);

let buildReadFailed = false;

async function loadCatalog(): Promise<CatalogServer[]> {
  if (!supabaseConfig()) return builtIn;
  const building = process.env["NEXT_PHASE"] === "phase-production-build";
  if (building && buildReadFailed) return builtIn;
  try {
    const { source, rows } = await readDatabase();
    if (source === "builtin") return builtIn;
    const stored = rows
      .map((row) => fromRow(row, (path) => publicImageUrl("server-images", path)))
      .filter((server): server is CatalogServer => server !== null);
    return source === "database" ? stored : mergeCatalog(builtIn, stored);
  } catch (error) {
    const code = (error as { code?: string }).code;
    console.error("[catalog] database not read:", code || (error as Error).message);
    // While building, or before the database exists, the built-in catalog is the right page.
    if (building) {
      buildReadFailed = true;
      return builtIn;
    }
    if (code && NOT_SET_UP.has(code)) return builtIn;
    // While running, fail the refresh: Next.js then keeps serving the last good page.
    throw error;
  }
}

export const getServers = cache(loadCatalog);

export async function getServer(slug: string): Promise<CatalogServer | undefined> {
  return (await getServers()).find((server) => server.slug === slug);
}

export async function getRelatedServers(
  server: CatalogServer,
  limit = 4,
): Promise<CatalogServer[]> {
  return (await getServers())
    .filter(
      (other) =>
        other.slug !== server.slug &&
        other.brand === server.brand &&
        other.formFactor === server.formFactor,
    )
    .slice(0, limit);
}
