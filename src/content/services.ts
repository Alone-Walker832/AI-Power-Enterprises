import { services, company, siteConfig } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/services";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "IT Services in Pakistan | Servers, CCTV, Networking, SLA";
export const PAGE_DESCRIPTION =
  "Enterprise IT services in Pakistan — servers, storage, networking, IP CCTV, software licensing, managed services and 24/7 SLA support with 30-minute response.";
export const PAGE_KEYWORDS = [
  "IT services Pakistan",
  "enterprise IT Karachi",
  "server solutions Pakistan",
  "CCTV installation Karachi",
  "networking solutions Pakistan",
  "enterprise software licensing Pakistan",
  "managed IT services Pakistan",
  "24/7 IT support Karachi",
  "SLA support Pakistan",
  "data centre solutions Pakistan",
  "storage solutions Pakistan",
  "systems integration Pakistan",
];

// ═══════════════════════════════════════════════════════════════════
// SERVICES FAQS (FAQPage schema + voice search)
// ═══════════════════════════════════════════════════════════════════
export const servicesFaqs = [
  {
    question: "What IT services does AI Power Enterprises provide?",
    answer:
      "We provide enterprise servers and compute, storage and backup, data centre solutions, networking (LAN/WAN/Wi-Fi), IP CCTV surveillance, software licensing, managed IT services, disaster recovery and 24/7 SLA-based support across Pakistan.",
  },
  {
    question: "Do you offer managed IT services and 24/7 support?",
    answer:
      "Yes. Our managed services include helpdesk, infrastructure monitoring, incident and problem management, preventive maintenance, and resident engineering — with mission-critical 24/7 × 365 SLA options.",
  },
  {
    question: "What is your SLA response time?",
    answer:
      "Our contractual SLA commitment is a 30-minute initial response, 24/7, with part replacement within 4 working hours and onsite intervention supported by spare parts pools.",
  },
  {
    question: "Can you support infrastructure from other vendors?",
    answer:
      "Yes. We support multi-vendor environments across Microsoft, Red Hat, VMware, HPE, Dell, Cisco and Fujitsu — including existing infrastructure not originally supplied by us.",
  },
  {
    question: "Where are you located and which cities do you cover?",
    answer:
      "Our head office is in Karachi with offices in Islamabad and Lahore, plus field support across Multan, Faisalabad, Peshawar, Gilgit and Quetta.",
  },
  {
    question: "How do I request a quote or site assessment?",
    answer: `Call our office at ${company.phone}, WhatsApp us at ${company.whatsapp}, or email ${company.emails.sales} to schedule a site assessment and discuss scope.`,
  },
];
