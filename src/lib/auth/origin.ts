import "server-only";
import { headers } from "next/headers";
import { siteConfig } from "@/data/companyData";

/**
 * The address to put in emailed and OAuth links: the one the visitor is on (so previews work),
 * but only if it is one of ours. A forged Host header falls back to the live site.
 */
export async function requestOrigin(): Promise<string> {
  const host = (await headers()).get("host") ?? "";
  // A developer machine has no certificate.
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`;
  const known = [
    siteConfig.url,
    process.env["NEXT_PUBLIC_SITE_URL"],
    process.env["VERCEL_URL"],
    process.env["VERCEL_BRANCH_URL"],
  ].map((value) => value?.replace(/^https?:\/\//, "").replace(/\/.*$/, ""));
  if (known.includes(host)) return `https://${host}`;
  return siteConfig.url;
}
