import { company, siteConfig, services } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/cctv";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "IP CCTV & Surveillance Solutions in Pakistan | Enterprise Grade";
export const PAGE_DESCRIPTION =
  "IP CCTV design, site assessment, network video transmission, storage, command rooms and preventive maintenance for enterprise sites across Pakistan.";
export const PAGE_KEYWORDS = [
  "CCTV solutions Pakistan",
  "IP camera installation Karachi",
  "enterprise surveillance Pakistan",
  "CCTV AMC Karachi",
  "IP CCTV design Pakistan",
  "NVR storage solutions Pakistan",
  "video management system Karachi",
  "ANPR cameras Pakistan",
  "thermal cameras Pakistan",
  "command room integration Karachi",
  "access control integration Pakistan",
  "24/7 CCTV maintenance Karachi",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const cctvFaqs = [
  {
    question: "Do you design and install IP CCTV systems in Pakistan?",
    answer:
      "Yes. We handle full lifecycle IP CCTV — site assessment, camera placement and lens calculations, PoE switching and fibre backbone, NVR/SAN storage sizing, VMS deployment, command room setup, and ongoing preventive maintenance across Pakistan.",
  },
  {
    question: "Which CCTV brands do you supply and support?",
    answer:
      "We work with leading enterprise security brands including Hikvision, Dahua, Axis Communications and Bosch Security — selecting the right fit for your environment, budget and integration needs.",
  },
  {
    question: "Can you integrate CCTV with access control and network infrastructure?",
    answer:
      "Yes. We integrate CCTV with door controllers, biometrics, intercom systems, and your enterprise network using VLAN segmentation, QoS, PoE, and secure remote access — creating a unified security ecosystem.",
  },
  {
    question: "How long is video retention typically configured for?",
    answer:
      "Retention depends on your compliance and operational requirements. We size NVR/SAN storage for typical retention windows of 30, 60, 90, or 180 days — with redundancy, archiving and fast retrieval built-in.",
  },
  {
    question: "Do you offer CCTV AMC and preventive maintenance?",
    answer:
      "Yes. We offer Annual Maintenance Contracts covering scheduled health checks, lens cleaning, firmware updates, fault repair, spare parts availability and 24/7 SLA-backed support.",
  },
  {
    question: "What is the SLA response time for CCTV issues?",
    answer: `Our contractual SLA commitment is a 30-minute initial response, 24/7 × 365 coverage, with part replacement within 4 working hours and onsite intervention from our 3 offices. Contact ${company.phone} for details.`,
  },
  {
    question: "Where does AI Power Enterprises provide CCTV and surveillance services in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and installs and maintains IP CCTV systems from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
