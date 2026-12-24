import { company, siteConfig } from "@/data/companyData";

// ═══════════════════════════════════════════════════════════════════
// PAGE-LEVEL SEO CONSTANTS
// ═══════════════════════════════════════════════════════════════════
export const PAGE_PATH = "/contact";
export const PAGE_URL = `${siteConfig.url}${PAGE_PATH}`;
export const PAGE_TITLE = "Contact AI Power Enterprises | Karachi IT Services & 24/7 SLA Desk";
export const PAGE_DESCRIPTION =
  "Contact AI Power Enterprises in Karachi for SLA support, CCTV, servers, data centre and network cabling. Email, WhatsApp or call the 24/7 SLA desk.";
export const PAGE_KEYWORDS = [
  "contact AI Power Enterprises",
  "IT services Karachi contact",
  "SLA support contact Pakistan",
  "24/7 IT helpdesk Karachi",
  "IT company contact Karachi",
  "enterprise IT support contact",
  "IT services Shahrah-e-Faisal",
  "CCTV services contact Karachi",
];

// ═══════════════════════════════════════════════════════════════════
// CONTACT PAGE FAQS
// ═══════════════════════════════════════════════════════════════════
export const contactFaqs = [
  {
    question: "How quickly will you respond to my enquiry?",
    answer:
      "We typically respond to all business enquiries within one business hour during Pakistan Standard Time. For active SLA contracts, our initial response commitment is 30 minutes, 24/7 × 365.",
  },
  {
    question: "What is your office address in Karachi?",
    answer: `Our head office is at ${company.address}. We also have offices in Islamabad and Lahore, with field support across Multan, Faisalabad, Peshawar, Gilgit and Quetta.`,
  },
  {
    question: "Can I speak to someone urgently for an outage?",
    answer: `Yes. For active SLA contracts, call the 24/7 SLA desk at ${company.phone}. For non-contract urgent requests, WhatsApp ${company.whatsapp} for fastest response.`,
  },
  {
    question: "Do you support clients outside Karachi?",
    answer:
      "Yes. We provide nationwide coverage through our offices and field support teams — including overseas remote support for select engagements.",
  },
  {
    question: "Which email should I use for sales vs general enquiries?",
    answer: `Use ${company.emails.sales} for pricing, quotes and new engagements. Use ${company.emails.info} for general information, support clarifications and partnerships.`,
  },
];
