/**
 * Checks the route protection of a production build: run `npm run build` first. It starts the
 * site twice (with and without ADMIN_PATH) on spare ports and needs no database.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEXT = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
const SECRET = "route-test-console";

if (!fs.existsSync(path.join(ROOT, ".next", "BUILD_ID"))) {
  console.error("No production build found. Run: npm run build");
  process.exit(1);
}

let passed = 0;
const failures = [];
const check = (name, ok, detail = "") => {
  if (ok) passed += 1;
  else failures.push(`${name}${detail ? `: ${detail}` : ""}`);
};

const freePort = () =>
  new Promise((resolve) => {
    const server = net.createServer().listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

async function withSite(adminPath, test) {
  const port = await freePort();
  const child = spawn(process.execPath, [NEXT, "start", "-p", String(port)], {
    cwd: ROOT,
    env: { ...process.env, ADMIN_PATH: adminPath },
    stdio: "ignore",
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let attempt = 0; ; attempt += 1) {
      try {
        await fetch(`${base}/robots.txt`);
        break;
      } catch (error) {
        if (attempt > 60) throw error;
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    await test(async (route, headers = {}) => {
      const response = await fetch(base + route, { redirect: "manual", headers });
      return { status: response.status, headers: response.headers, body: await response.text() };
    });
  } finally {
    child.kill();
  }
}

await withSite(SECRET, async (get) => {
  for (const route of ["/admin", "/admin/console", "/admin/enroll", "/ADMIN", "/%61dmin"]) {
    const page = await get(route);
    check(`${route} is 404`, page.status === 404, `status ${page.status}`);
    check(`${route} does not reveal the console`, !page.body.includes("Platform console"));
  }
  const forged = await get("/admin", { "x-ape-admin-gate": SECRET });
  check("a forged gate header opens nothing", forged.status === 404, `status ${forged.status}`);

  const login = await get(`/${SECRET}`);
  check("the admin path answers", login.status === 200, `status ${login.status}`);
  check("it is the console sign-in", login.body.includes("<title>Platform console</title>"));
  check("it is not indexable", /noindex/.test(login.headers.get("x-robots-tag") ?? ""));
  check("it is not cached", /no-store/.test(login.headers.get("cache-control") ?? ""));
  check("it sends no referrer", login.headers.get("referrer-policy") === "no-referrer");

  const console_ = await get(`/${SECRET}/console`);
  check(
    "the console needs sign-in",
    console_.status === 307 && console_.headers.get("location") === `/${SECRET}`,
    `status ${console_.status}`,
  );

  // Every dashboard page stands behind the same check, whatever the address.
  const sections = [
    "products",
    "servers",
    "services",
    "categories",
    "orders",
    "customers",
    "tickets",
    "sla",
    "inventory",
    "enquiries",
    "content",
    "blog",
    "partners",
    "clients",
    "faqs",
    "sections",
    "settings",
    "licenses/new",
    "coupons",
    "servers/new",
    "orders/00000000-0000-0000-0000-000000000000",
    "invoices",
    "invoices/00000000-0000-0000-0000-000000000000",
    "notifications",
  ];
  for (const section of sections) {
    const page = await get(`/${SECRET}/console/${section}`);
    check(
      `console/${section} needs sign-in`,
      page.status === 307 && page.headers.get("location") === `/${SECRET}`,
      `status ${page.status} ${page.headers.get("location")}`,
    );
    const direct = await get(`/admin/console/${section}`);
    check(`/admin/console/${section} is 404`, direct.status === 404, `status ${direct.status}`);
  }

  const blocked = await get("/auth/blocked");
  check(
    "the blocked page signs nobody else out",
    (blocked.headers.get("location") ?? "").endsWith("/dashboard") &&
      !blocked.headers.get("set-cookie"),
    `status ${blocked.status} ${blocked.headers.get("location")}`,
  );

  const dashboard = await get("/dashboard/profile");
  check(
    "the dashboard needs sign-in",
    dashboard.status === 307 &&
      (dashboard.headers.get("location") ?? "").endsWith("/login?next=%2Fdashboard%2Fprofile"),
    `status ${dashboard.status} ${dashboard.headers.get("location")}`,
  );

  // Orders, slips and their PDF files are only for the customer who is signed in.
  for (const route of [
    "/dashboard/checkout",
    "/dashboard/orders/AIPE-2601-00001",
    "/dashboard/orders/AIPE-2601-00001/pdf",
    "/dashboard/licenses",
    "/dashboard/invoices",
    "/dashboard/invoices/INV-2601-00001",
    "/dashboard/invoices/INV-2601-00001/pdf",
    "/dashboard/support",
    "/dashboard/support/new",
    "/dashboard/support/TKT-000001",
    "/dashboard/notifications",
    "/dashboard/quotation/pdf",
  ]) {
    const page = await get(route);
    check(
      `${route} needs sign-in`,
      page.status === 307 && (page.headers.get("location") ?? "").includes("/login?next="),
      `status ${page.status} ${page.headers.get("location")}`,
    );
  }
  const sitemap = await get("/sitemap.xml");
  check("the sitemap lists no account or order page", !sitemap.body.includes("/dashboard"));

  const callback = await get("/auth/callback?next=https://example.com");
  check(
    "the auth callback never leaves the site",
    !(callback.headers.get("location") ?? "").includes("example.com"),
  );

  // Security headers, as a visitor receives them.
  const { headers } = await get("/about");
  const csp = headers.get("content-security-policy") ?? "";
  const directive = (name) => csp.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";
  for (const [name, expected] of [
    ["x-frame-options", "DENY"],
    ["x-content-type-options", "nosniff"],
    ["referrer-policy", "strict-origin-when-cross-origin"],
    ["cross-origin-opener-policy", "same-origin"],
  ]) {
    check(`${name} is ${expected}`, headers.get(name) === expected, `${headers.get(name)}`);
  }
  check("HSTS is sent", (headers.get("strict-transport-security") ?? "").includes("max-age="));
  check("the camera is off", (headers.get("permissions-policy") ?? "").includes("camera=()"));
  check("nothing may frame the site", directive("frame-ancestors").endsWith("'none'"));
  check("plugins are off", directive("object-src").endsWith("'none'"));
  check(
    "no directive allows every host",
    csp.split(/[ ;]+/).every((source) => !["*", "https:", "http:"].includes(source)),
    csp,
  );
  check("scripts cannot use eval", !directive("script-src").includes("unsafe-eval"));
  check("the framework is not announced", !headers.get("x-powered-by"));

  const missing = await get("/products/no-such-product");
  check("a missing product is 404", missing.status === 404, `status ${missing.status}`);
  check("and is marked noindex", missing.body.includes('name="robots" content="noindex"'));

  for (const route of ["/", "/sitemap.xml", "/robots.txt"]) {
    const page = await get(route);
    check(`${route} is public`, page.status === 200, `status ${page.status}`);
    check(`${route} does not name the admin path`, !page.body.includes(SECRET));
  }
});

await withSite("", async (get) => {
  for (const route of [`/${SECRET}`, "/admin"]) {
    const page = await get(route);
    check(`without ADMIN_PATH, ${route} is 404`, page.status === 404, `status ${page.status}`);
  }
});

// Nothing server-only may reach the browser.
const bundles = fs
  .readdirSync(path.join(ROOT, ".next", "static"), { recursive: true })
  .filter((name) => String(name).endsWith(".js"))
  .map((name) => fs.readFileSync(path.join(ROOT, ".next", "static", String(name)), "utf8"))
  .join("\n");
const secrets = [
  process.env["ADMIN_PATH"],
  process.env["SUPABASE_SERVICE_ROLE_KEY"],
  "ADMIN_PATH",
  "SUPABASE_SERVICE_ROLE_KEY",
  "x-ape-admin-gate",
  "consume_rate_limit",
].filter(Boolean);
for (const [index, secret] of secrets.entries()) {
  check(`browser bundles hold no server secret #${index + 1}`, !bundles.includes(secret));
}

console.log(`${passed} checks passed, ${failures.length} failed`);
if (failures.length) {
  console.error(failures.map((failure) => `  FAIL ${failure}`).join("\n"));
  process.exit(1);
}
