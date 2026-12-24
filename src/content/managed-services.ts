import { company, siteConfig, services } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/managed-services";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Managed IT Services in Pakistan | 24/7 Helpdesk & Support";
export const PAGE_DESCRIPTION =
  "Managed IT services in Pakistan — 24/7 helpdesk, incident management, preventive maintenance, resident engineering and SLA-backed support.";
export const PAGE_KEYWORDS = [
  "managed IT services Pakistan",
  "24/7 IT support Karachi",
  "IT helpdesk Pakistan",
  "IT AMC Karachi",
  "resident engineer Pakistan",
  "managed services provider Pakistan",
  "remote infrastructure monitoring",
  "incident management Pakistan",
  "preventive maintenance IT",
  "outsourced IT operations Pakistan",
  "enterprise IT support Karachi",
  "SLA managed support Pakistan",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const managedFaqs = [
  {
    question: "What are managed IT services?",
    answer:
      "Managed IT services are outsourced IT operations delivered under a contractual agreement — covering helpdesk, infrastructure monitoring, incident and problem management, preventive maintenance, and reporting across your environment.",
  },
  {
    question: "Do you provide 24/7 helpdesk support in Pakistan?",
    answer:
      "Yes. Our centralised helpdesk operates 24/7 × 365 for mission-critical contracts, with a 30-minute initial response commitment and defined escalation paths.",
  },
  {
    question: "What is included in your managed services package?",
    answer:
      "Our packages cover infrastructure monitoring, helpdesk and call management, incident and problem management, preventive maintenance, hardware and OS support, network support, backup and recovery, resident engineering and technical consultancy.",
  },
  {
    question: "Do you offer resident engineering services?",
    answer:
      "Yes. We deploy dedicated on-site engineers for continuous support and maintenance, backed by our regional offices and escalation teams.",
  },
  {
    question: "How do you handle incident escalation?",
    answer:
      "Every engagement includes a defined escalation matrix with named contacts, response-time commitments per severity level, and quarterly service reviews to track performance.",
  },
  {
    question: "Can you support infrastructure from multiple vendors?",
    answer: `Yes. We support multi-vendor environments across Microsoft, Red Hat, VMware, HPE, Dell, Cisco and Fujitsu. Contact ${company.phone} to schedule a managed-services assessment.`,
  },
  {
    question: "Where does AI Power Enterprises deliver managed IT services in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and delivers managed IT services from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
