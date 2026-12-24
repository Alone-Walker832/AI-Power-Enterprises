import { company, siteConfig } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/storage";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Enterprise Storage & Backup Solutions in Pakistan | SAN, NAS";
export const PAGE_DESCRIPTION =
  "Enterprise storage & backup in Pakistan — SAN, NAS, all-flash arrays, tape archival, replication and disaster recovery. Deployed and supported 24/7 nationwide.";
export const PAGE_KEYWORDS = [
  "enterprise storage Pakistan",
  "SAN NAS solutions Karachi",
  "backup solutions Pakistan",
  "all-flash storage Karachi",
  "disaster recovery Pakistan",
  "storage area network Pakistan",
  "NAS storage Karachi",
  "ransomware protection Pakistan",
  "LTO tape archive Pakistan",
  "replication Pakistan",
  "storage AMC Pakistan",
  "24/7 storage support Karachi",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const storageFaqs = [
  {
    question: "What storage solutions do you provide in Pakistan?",
    answer:
      "We design and deploy Fibre Channel and iSCSI SAN, enterprise NAS (NFS/SMB/CIFS), all-flash and hybrid arrays, LTO tape archives, backup appliances, and disaster recovery infrastructure across Pakistan.",
  },
  {
    question: "Do you offer all-flash and hybrid storage arrays?",
    answer:
      "Yes. We supply NVMe all-flash arrays for databases and virtualization, plus hybrid SSD-cached arrays that balance performance and cost for mixed workloads.",
  },
  {
    question: "How do you protect against ransomware?",
    answer:
      "We implement immutable backups, air-gapped copies, disk and tape-based retention, and rapid recovery workflows — layered with data-at-rest encryption and key management.",
  },
  {
    question: "Do you support backup and disaster recovery?",
    answer:
      "Yes. We design RPO/RTO-aligned backup and disaster recovery strategies with replication, snapshots, automated failover, and documented recovery runbooks tested regularly.",
  },
  {
    question: "Which storage brands do you support?",
    answer:
      "We support HPE, Dell EMC, NetApp, Pure Storage and other enterprise storage platforms, along with Veeam and other backup software ecosystems.",
  },
  {
    question: "What is the SLA response time for storage hardware?",
    answer: `Our contractual SLA commitment is a 30-minute initial response, 24/7 × 365 coverage, with part replacement within 4 working hours and onsite intervention from our 3 offices. Contact ${company.phone} for details.`,
  },
  {
    question: "Where does AI Power Enterprises provide enterprise storage solutions in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi and deploys and supports SAN, NAS and backup infrastructure from our 3 offices — Karachi (Head Office), Islamabad and Lahore.",
  },
];
