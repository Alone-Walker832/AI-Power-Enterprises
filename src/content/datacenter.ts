import { company, siteConfig, services } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/datacenter";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Data Centre Solutions in Pakistan | Design, Build & Operate";
export const PAGE_DESCRIPTION =
  "End-to-end data centre solutions in Karachi & Pakistan — design, racks, structured cabling, power, cooling, monitoring and 24/7 support.";
export const PAGE_KEYWORDS = [
  "data centre solutions Pakistan",
  "data center design Karachi",
  "server rack installation Pakistan",
  "enterprise data centre Karachi",
  "structured cabling Pakistan",
  "data center cooling Karachi",
  "TIA-942 data centre Pakistan",
  "data centre build Pakistan",
  "DCIM Pakistan",
  "CRAC cooling Karachi",
  "data centre AMC Pakistan",
  "24/7 data centre support",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const datacenterFaqs = [
  {
    question: "What data centre services do you provide in Pakistan?",
    answer:
      "We provide end-to-end data centre solutions — site survey, rack and enclosure systems, structured cabling (Cat6/Cat6A/fibre), power distribution with UPS, precision cooling, physical security, DCIM monitoring, and 24/7 operations support across Pakistan.",
  },
  {
    question: "Do you design data centres to TIA-942 standards?",
    answer:
      "Yes. Our data centre designs follow TIA-942 cabling standards, Uptime Institute tier guidance, and BICSI-aligned engineering practices with full as-built documentation and certification.",
  },
  {
    question: "Can you build a data centre inside our existing facility?",
    answer:
      "Absolutely. We routinely build data centre environments inside existing offices, warehouses and industrial sites — with load calculations, thermal analysis, and power/cooling capacity planning done before any rack is installed.",
  },
  {
    question: "What power and cooling solutions do you deploy?",
    answer:
      "We deploy redundant power paths, rack PDUs, UPS sizing with battery backup, generator integration, precision CRAC units, in-row cooling, hot-aisle containment, and environmental monitoring of temperature and humidity.",
  },
  {
    question: "Do you provide DCIM and monitoring?",
    answer:
      "Yes. We deploy DCIM platforms that monitor power, cooling, humidity, and access events in real time, with alerting and reporting dashboards integrated into our 24/7 operations centre.",
  },
  {
    question: "What is the SLA for data centre support?",
    answer: `Our contractual SLA commitment is a 30-minute initial response, 24/7 × 365 coverage, with part replacement within 4 working hours and onsite intervention from our 3 offices. Contact ${company.phone} for details.`,
  },
  {
    question: "Where does AI Power Enterprises provide data centre solutions in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and delivers data centre design, build and operations from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
