/**
 * The site settings the dashboard can change. A setting is stored only while it differs from the
 * value built into the website, so nothing on the public site changes until the owner edits it.
 */
import { company } from "@/data/companyData";

export const SERVER_SOURCE_KEY = "catalog.servers_source";

export type ServerSource = "builtin" | "merged" | "database";

export const SERVER_SOURCES: { value: ServerSource; label: string; help: string }[] = [
  {
    value: "builtin",
    label: "Built-in catalog",
    help: "The website shows the models built into it. Dashboard servers are not shown yet.",
  },
  {
    value: "merged",
    label: "Built-in catalog plus dashboard",
    help: "A published dashboard server replaces the built-in model with the same address, and new ones are added. Nothing disappears.",
  },
  {
    value: "database",
    label: "Dashboard only",
    help: "The website shows exactly your published dashboard servers.",
  },
];

export const isServerSource = (value: unknown): value is ServerSource =>
  value === "builtin" || value === "merged" || value === "database";

/** Pages that keep their built-in content until the owner switches them to the database. */
export const SERVICES_SOURCE_KEY = "content.services_source";
export const HOME_SOURCE_KEY = "content.home_source";

/** Lists that switch to the dashboard one by one. An empty list keeps the built-in one. */
export const LIST_SOURCES = [
  { key: "content.partners_source", name: "partners_source", label: "Partners" },
  { key: "content.clients_source", name: "clients_source", label: "Clients" },
  { key: "content.faqs_source", name: "faqs_source", label: "FAQs" },
  { key: "content.stats_source", name: "stats_source", label: "Homepage numbers" },
] as const;

export type ListSourceKey = (typeof LIST_SOURCES)[number]["key"];

export type ContentSource = "builtin" | "database";

export const isContentSource = (value: unknown): value is ContentSource =>
  value === "builtin" || value === "database";

export interface ContactSetting {
  key: string;
  label: string;
  fallback: string;
  max: number;
}

/** Shown in the header, footer, contact page and home page. */
export const CONTACT_SETTINGS: ContactSetting[] = [
  { key: "company.phone", label: "Phone", fallback: company.phone, max: 40 },
  { key: "company.whatsapp", label: "WhatsApp", fallback: company.whatsapp, max: 40 },
  { key: "company.email_info", label: "General email", fallback: company.emails.info, max: 200 },
  { key: "company.email_sales", label: "Sales email", fallback: company.emails.sales, max: 200 },
  { key: "company.address", label: "Head Office address", fallback: company.address, max: 300 },
  { key: "company.hours", label: "Office hours", fallback: company.hours.display, max: 120 },
];
