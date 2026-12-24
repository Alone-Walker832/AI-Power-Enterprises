import { company, offices, partners, siteConfig } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/about";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "About AI Power Enterprises | Enterprise IT Partner in Pakistan";
export const PAGE_DESCRIPTION =
  "Karachi-based AI Power Enterprises delivers enterprise IT infrastructure, systems integration, managed services and 24/7 SLA support across Pakistan.";
export const PAGE_KEYWORDS = [
  "about AI Power Enterprises",
  "enterprise IT company Pakistan",
  "IT services company Karachi",
  "systems integrator Pakistan",
  "managed services provider Karachi",
  "IT infrastructure partner Pakistan",
  "enterprise IT consultancy Karachi",
  "24/7 IT support company Pakistan",
  "Microsoft Red Hat Cisco partner Pakistan",
  "IT SLA provider Karachi",
];

// ═══════════════════════════════════════════════════════════════════
// PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const aboutFaqs = [
  {
    question: "What does AI Power Enterprises do?",
    answer:
      "AI Power Enterprises is a technology-driven solutions and services company providing enterprise IT infrastructure, systems integration, managed services, professional consultancy, and 24/7 SLA-based technical support to organisations across Pakistan and select international markets.",
  },
  {
    question: "Where is AI Power Enterprises based?",
    answer: `Our head office is in Karachi at ${company.address}. We have offices in Islamabad and Lahore, with field support across Multan, Faisalabad, Peshawar, Gilgit and Quetta.`,
  },
  {
    question: "What industries do you serve?",
    answer:
      "We serve Banking & Financial Services (BFSI), Industrial & Manufacturing, Oil & Gas, FMCG, Healthcare, Education, and Telecommunications — organisations where uptime, compliance and rapid response are business-critical.",
  },
  {
    question: "What technology partners do you work with?",
    answer:
      "We maintain certified alignments with leading enterprise technology vendors including Microsoft, Red Hat, Cisco, HPE, Dell and Fujitsu — enabling enterprise-grade delivery across compute, storage, networking and cloud.",
  },
  {
    question: "What makes AI Power Enterprises different?",
    answer:
      "We combine multi-vendor engineering expertise, a disciplined 6-step implementation methodology, nationwide onsite coverage from 3 offices, and contractual 30-minute SLA commitments — with a customer-centric approach focused on long-term partnerships rather than one-time deals.",
  },
  {
    question: "How can we start working with AI Power Enterprises?",
    answer: `Contact our team at ${company.phone}, email ${company.emails.sales}, or WhatsApp ${company.whatsapp}. We start with a scoping discussion, followed by a formal proposal and SLA framework aligned to your environment.`,
  },
  {
    question: "What cities does AI Power Enterprises serve in Pakistan?",
    answer:
      "AI Power Enterprises has its Head Office in Karachi at Shahrah-e-Faisal and offices in Islamabad and Lahore, with field support in Multan, Faisalabad, Peshawar, Gilgit and Quetta — giving us nationwide coverage.",
  },
];
