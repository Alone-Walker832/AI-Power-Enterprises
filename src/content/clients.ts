import { clients, partners, company, siteConfig } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/clients";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Clients & Strategic Partners | AI Power Enterprises Pakistan";
export const PAGE_DESCRIPTION =
  "Trusted by banks, industrial groups, hospitals, universities and telecom operators across Pakistan. Certified Microsoft, Red Hat, Cisco, HPE and Dell partners.";
export const PAGE_KEYWORDS = [
  "AI Power Enterprises clients",
  "enterprise IT clients Pakistan",
  "BFSI IT services Pakistan",
  "banking IT support Karachi",
  "industrial IT services Pakistan",
  "healthcare IT Pakistan",
  "education IT services Karachi",
  "telecom IT Pakistan",
  "Microsoft partner Pakistan",
  "Cisco partner Karachi",
  "HPE partner Pakistan",
  "enterprise IT vendor Pakistan",
];

// ═══════════════════════════════════════════════════════════════════
// CLIENTS PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const clientsFaqs = [
  {
    question: "Which industries does AI Power Enterprises serve?",
    answer:
      "We serve Banking & Financial Services (BFSI), Industrial & Manufacturing, Oil & Gas, FMCG, Healthcare, Education, and Telecommunications across Pakistan and select international markets.",
  },
  {
    question: "Can I request a reference from an existing client?",
    answer:
      "Yes. For qualified enterprise engagements, we can provide client references in your specific industry following an initial assessment and mutual NDA. Contact our sales team to discuss.",
  },
  {
    question: "Are you certified partners of the technology vendors you support?",
    answer:
      "Yes. We maintain certified partnerships and trained engineering teams across Microsoft, Red Hat, Cisco, HPE, Dell and Fujitsu — enabling enterprise-grade delivery and multi-vendor support.",
  },
  {
    question: "Do you work with public sector and regulated organisations?",
    answer:
      "Yes. We serve public sector, healthcare, and regulated industries including banking where compliance, audit trails and defined SLAs are essential to every engagement.",
  },
  {
    question: "How do we start working with AI Power Enterprises?",
    answer: `Contact our sales team at ${company.phone} or email ${company.emails.sales}. We start with a scoping discussion, followed by a formal proposal and SLA framework aligned to your environment.`,
  },
];
