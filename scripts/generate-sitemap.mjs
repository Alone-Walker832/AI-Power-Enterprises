/**
 * Records the built-in pages for the sitemap, dated from the real modification time of each
 * page's view file. Run automatically by `npm run build` (see package.json "prebuild").
 *
 * The sitemap itself is src/app/sitemap.ts: it adds the server, product, service and blog pages
 * that are public at the moment, so it follows the dashboard without a new deployment.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const VIEWS_DIR = path.join(ROOT, "src", "views");
const OUT_FILE = path.join(ROOT, "src", "data", "sitemap-static.json");

/** Explicit page set with relative priority. */
const PAGES = [
  { file: "home.tsx", path: "/", priority: "1.0" },
  { file: "services.tsx", path: "/services", priority: "0.9" },
  { file: "sla.tsx", path: "/sla", priority: "0.9" },
  { file: "contact.tsx", path: "/contact", priority: "0.8" },
  { file: "datacenter.tsx", path: "/datacenter", priority: "0.8" },
  { file: "servers.tsx", path: "/servers", priority: "0.8" },
  { file: "storage.tsx", path: "/storage", priority: "0.8" },
  { file: "networking.tsx", path: "/networking", priority: "0.8" },
  { file: "cctv.tsx", path: "/cctv", priority: "0.8" },
  {
    file: "managed-services.tsx",
    path: "/managed-services",
    priority: "0.8",
  },
  { file: "about.tsx", path: "/about", priority: "0.7" },
  { file: "clients.tsx", path: "/clients", priority: "0.7" },
];

function toIsoDate(filePath) {
  const { mtimeMs } = fs.statSync(filePath);
  // W3C datetime format, date only — Google accepts YYYY-MM-DD.
  return new Date(mtimeMs).toISOString().slice(0, 10);
}

const entries = PAGES.map((page) => {
  const abs = path.join(VIEWS_DIR, page.file);

  if (!fs.existsSync(abs)) {
    throw new Error(
      `[sitemap] View file missing for ${page.path}: ${page.file}. ` +
        `Sitemap generation aborted so a broken sitemap is never published.`,
    );
  }
  return { path: page.path, priority: Number(page.priority), lastModified: toIsoDate(abs) };
});

// Guard: warn if a view file exists on disk but is not in PAGES, so new
// pages cannot be silently omitted from the sitemap.
const onDisk = fs.readdirSync(VIEWS_DIR).filter((f) => f.endsWith(".tsx"));
const listed = new Set(PAGES.map((p) => p.file));
const missing = onDisk.filter((f) => !listed.has(f));

if (missing.length > 0) {
  console.warn(
    `[sitemap] WARNING — these view files are NOT in the sitemap: ${missing.join(", ")}\n` +
      `[sitemap] Add them to PAGES in scripts/generate-sitemap.mjs to avoid losing crawl signal.`,
  );
}

fs.writeFileSync(OUT_FILE, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
console.log(`[sitemap] Recorded ${entries.length} built-in pages`);
