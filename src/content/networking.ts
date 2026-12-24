import { company, siteConfig, services } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/networking";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Enterprise Networking Solutions in Pakistan | LAN, WAN, Wi-Fi";
export const PAGE_DESCRIPTION =
  "Structured cabling (Cat6/Cat6A/fibre), enterprise routing & switching, wireless, next-gen firewalls and VPN — deployed and supported nationwide in Pakistan.";
export const PAGE_KEYWORDS = [
  "networking solutions Pakistan",
  "structured cabling Karachi",
  "enterprise Wi-Fi deployment",
  "Cisco networking Pakistan",
  "HPE Aruba networking Karachi",
  "next-gen firewall Pakistan",
  "VPN solutions Karachi",
  "LAN WAN solutions Pakistan",
  "fibre optic cabling Karachi",
  "data centre networking Pakistan",
  "network AMC Pakistan",
  "24/7 network support Karachi",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const networkingFaqs = [
  {
    question: "Do you install structured cabling in Pakistan?",
    answer:
      "Yes. We install Cat6, Cat6A, single-mode and multi-mode fibre-optic cabling with Fluke-certified testing, structured cable management, patch panels, and full documentation across Pakistan.",
  },
  {
    question: "Which networking vendors do you support?",
    answer:
      "We design, deploy and support Cisco, HPE Aruba, Dell Networking, and Fortinet infrastructure — including access, distribution and core-layer switching, wireless controllers and next-gen firewalls.",
  },
  {
    question: "Do you provide enterprise Wi-Fi deployment?",
    answer:
      "Yes. We design and deploy scalable corporate Wi-Fi with enterprise access points, centralised controllers, 802.1X authentication, seamless roaming, and site surveys for coverage planning.",
  },
  {
    question: "What network security services do you provide?",
    answer:
      "We deploy next-gen firewalls with app-aware policies, site-to-site and client VPN, network access control (802.1X), and 24/7 monitoring with anomaly detection.",
  },
  {
    question: "What is the SLA response time for network support?",
    answer:
      "Our contractual SLA commitment is a 30-minute initial response, 24/7 × 365 coverage, with part replacement within 4 working hours and onsite intervention from our 3 offices.",
  },
  {
    question: "Can you support existing networks not installed by you?",
    answer: `Yes. We support multi-vendor environments including Cisco, HPE, Dell and Fortinet — regardless of who originally deployed the infrastructure. Contact ${company.phone} for an audit.`,
  },
  {
    question: "Where does AI Power Enterprises provide networking services in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and installs and supports networking infrastructure from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
