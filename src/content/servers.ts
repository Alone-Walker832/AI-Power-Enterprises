import { company, siteConfig } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/servers";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Enterprise Servers & Storage in Pakistan | HPE, Dell, Cisco";
export const PAGE_DESCRIPTION =
  "Enterprise servers, blade systems, SAN/NAS storage and backup infrastructure from HPE, Dell and Cisco — deployed and supported nationwide in Pakistan.";
export const PAGE_KEYWORDS = [
  "enterprise servers Pakistan",
  "blade servers Karachi",
  "HPE ProLiant Pakistan",
  "Dell PowerEdge Karachi",
  "Cisco UCS Pakistan",
  "SAN NAS solutions Karachi",
  "server AMC Pakistan",
  "storage solutions Pakistan",
  "backup infrastructure Pakistan",
  "virtualization Pakistan",
  "VMware vSphere Pakistan",
  "Red Hat OpenShift Pakistan",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const serversFaqs = [
  {
    question: "Which server brands do you supply and support in Pakistan?",
    answer:
      "We supply, deploy and support HPE ProLiant, Dell PowerEdge, Cisco UCS and Fujitsu enterprise servers, along with blade systems, engineered compute platforms and unified computing infrastructure.",
  },
  {
    question: "Do you provide SAN and NAS storage solutions?",
    answer:
      "Yes. We design and deploy Fibre Channel and iSCSI SAN, enterprise NAS (NFS/SMB/CIFS), all-flash and hybrid arrays, backup appliances, and disaster recovery orchestration for RPO/RTO targets.",
  },
  {
    question: "What virtualization platforms do you support?",
    answer:
      "We support VMware vSphere, Microsoft Hyper-V, and Red Hat OpenShift — including host builds, migration planning, high-availability clusters, and hybrid cloud integration.",
  },
  {
    question: "What is the SLA response time for server hardware?",
    answer:
      "Our contractual SLA commitment is a 30-minute initial response, 24/7 × 365 coverage, with part replacement within 4 working hours, backed by dedicated spare parts pools and onsite intervention.",
  },
  {
    question: "Can you support existing servers not purchased from you?",
    answer:
      "Yes. We support multi-vendor environments including HPE, Dell, Cisco, Fujitsu, Lenovo and others — regardless of where the equipment was originally procured.",
  },
  {
    question: "Do you offer server AMC and managed support?",
    answer: `Yes. We offer Annual Maintenance Contracts and managed support with preventive maintenance, monitoring, spare parts provisioning and quarterly service reporting. Contact ${company.phone} for a quote.`,
  },
  {
    question: "Where does AI Power Enterprises provide server and compute support in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and deploys and supports enterprise servers from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
