import { company, siteConfig, services, offices } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/sla";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "SLA-Based IT Support in Pakistan | 24/7 · 30-Min Response";
export const PAGE_DESCRIPTION =
  "Contractual SLA support in Pakistan — 30-minute initial response, 4-working-hour part replacement, 24/7 × 365 coverage and quarterly reporting.";
export const PAGE_KEYWORDS = [
  "SLA support Pakistan",
  "24/7 IT support Karachi",
  "AMC services Pakistan",
  "SLA managed services",
  "30 minute SLA response",
  "mission critical IT support Pakistan",
  "onsite IT support Pakistan",
  "spare parts SLA Pakistan",
  "contractual IT support",
  "IT maintenance contract Pakistan",
  "enterprise SLA support",
  "business critical IT support",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE-SPECIFIC FAQS
// ═══════════════════════════════════════════════════════════════════
export const slaFaqs = [
  {
    question: "What is your SLA response time in Pakistan?",
    answer:
      "Our contractual commitment is a 30-minute initial response, 24 hours a day, 7 days a week, with part replacement within 4 working hours for covered infrastructure.",
  },
  {
    question: "Do you offer 24/7 SLA support?",
    answer:
      "Yes. Our Mission-Critical SLA provides 24/7 × 365 call management, priority onsite intervention, and a dedicated spare parts pool for environments that cannot tolerate downtime.",
  },
  {
    question: "Where do you provide onsite SLA intervention?",
    answer:
      "We provide onsite SLA support from our Head Office in Karachi and our offices in Islamabad and Lahore, with field coverage across Multan, Faisalabad, Peshawar, Gilgit and Quetta.",
  },
  {
    question: "What is covered under the SLA?",
    answer:
      "Coverage includes call management, problem analysis and diagnosis, corrective action plans, onsite hardware intervention, spare parts provision, preventive maintenance and quarterly service reporting.",
  },
  {
    question: "Can the SLA be customised for our environment?",
    answer:
      "Yes. Our Customer-Defined SLA model lets you tailor coverage windows, response times, spare parts strategy and reporting cadence to match your operational criticality and budget.",
  },
  {
    question: "How do we start an SLA engagement?",
    answer: `Contact our SLA desk at ${company.phone}, WhatsApp us at ${company.whatsapp}, or email ${company.emails.sales} to schedule a site assessment and scope discussion.`,
  },
  {
    question: "Where does AI Power Enterprises provide SLA support in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and provides contractual SLA support from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
