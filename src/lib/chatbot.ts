import { chatbotFaqs, company, whatsappLink, telLink } from "@/data/companyData";

export type BotAction = {
  label: string;
  href: string;
  icon: "phone" | "whatsapp";
};

export const callAction: BotAction = { label: "Call Now", href: telLink(), icon: "phone" };
export const waAction: BotAction = {
  label: "WhatsApp Us",
  href: whatsappLink,
  icon: "whatsapp",
};

// ─── Keyword Matrix ───────────────────────────────────────────────
const keywordMatrix: {
  keys: string[];
  response: string;
  actions?: BotAction[];
}[] = [
  // ── Own orders and account ───────────────────────────────────────
  {
    keys: [
      "order status",
      "my order",
      "track order",
      "track my order",
      "delivery status",
      "my invoice",
      "invoice",
      "my ticket",
      "ticket status",
      "my license",
    ],
    response: `I cannot see orders, invoices or tickets. Sign in and open My account to see their current status, or contact our team with your order number.`,
    actions: [callAction, waAction],
  },

  // ── SLA / Contracts ──────────────────────────────────────────────
  {
    keys: [
      "sla",
      "response time",
      "maintenance contract",
      "amc",
      "30 min",
      "30-min",
      "contract",
      "support contract",
      "coverage window",
      "repair time",
      "escalation",
      "mission critical",
      "business critical",
    ],
    response: `Our SLA guarantees a 30-minute initial response, 24/7 × 365 coverage, and part replacement within 4 working hours. We have 3 offices: Karachi (Head Office), Islamabad and Lahore.`,
    actions: [callAction, waAction],
  },

  // ── CCTV ─────────────────────────────────────────────────────────
  {
    keys: [
      "cctv",
      "camera",
      "surveillance",
      "ip camera",
      "nvr",
      "dvr",
      "video surveillance",
      "security camera",
      "hikvision",
      "dahua",
      "axis",
      "bosch",
      "vms",
      "command room",
      "ptz",
    ],
    response: `We design, install, and maintain enterprise IP CCTV systems — from site assessment and camera placement to network video transmission, NVR/SAN storage, command rooms, and 24/7 SLA-backed preventive maintenance across Pakistan.`,
    actions: [callAction, waAction],
  },

  // ── Servers ───────────────────────────────────────────────────────
  {
    keys: [
      "server",
      "rack",
      "blade",
      "hpe",
      "proliant",
      "dell",
      "poweredge",
      "cisco ucs",
      "fujitsu",
      "compute",
      "processor",
      "cpu",
      "virtualization",
      "vmware",
      "hyper-v",
      "esxi",
      "openshift",
    ],
    response: `We supply and support HPE ProLiant, Dell PowerEdge, Cisco UCS and Fujitsu enterprise servers — including rack, blade and engineered compute platforms. We cover the full lifecycle from sizing and deployment to 24/7 SLA-backed hardware support.`,
    actions: [callAction, waAction],
  },

  // ── Data Centre ───────────────────────────────────────────────────
  {
    keys: [
      "data center",
      "data centre",
      "datacenter",
      "server room",
      "rack room",
      "crac",
      "ups",
      "power distribution",
      "dcim",
      "tia-942",
      "cooling",
      "hot aisle",
      "cold aisle",
      "containment",
      "pdu",
    ],
    response: `We build end-to-end data centre environments — TIA-942 design, server racks, structured cabling, UPS, precision CRAC cooling, DCIM monitoring, and 24/7 operations support. We serve organisations in Karachi, Islamabad, Lahore and across Pakistan.`,
    actions: [callAction, waAction],
  },

  // ── Networking ────────────────────────────────────────────────────
  {
    keys: [
      "network",
      "switch",
      "router",
      "wi-fi",
      "wifi",
      "wireless",
      "access point",
      "cabling",
      "cable",
      "cat6",
      "fibre",
      "fiber",
      "lan",
      "wan",
      "vlan",
      "firewall",
      "vpn",
      "fortinet",
      "aruba",
      "cisco",
      "structured cabling",
    ],
    response: `We deploy structured cabling (Cat6/Cat6A/fibre), enterprise routing & switching, corporate Wi-Fi, next-gen firewalls, and VPN — from site assessment to commissioning. All installations are Fluke-certified and supported with a 30-minute SLA.`,
    actions: [callAction, waAction],
  },

  // ── Storage / Backup / DR ─────────────────────────────────────────
  {
    keys: [
      "storage",
      "san",
      "nas",
      "backup",
      "disk",
      "array",
      "hard drive",
      "hdd",
      "raid",
      "replication",
      "snapshot",
      "netapp",
      "pure storage",
      "veeam",
      "disaster recovery",
      "ransomware",
      "all-flash",
      "nvme",
      "lto",
      "tape",
    ],
    response: `We design SAN, NAS, all-flash and hybrid storage arrays, plus ransomware-resilient backup with air-gapped copies, immutable backups, and disaster recovery with tested runbooks. Supported 24/7, with offices in Karachi, Islamabad and Lahore.`,
    actions: [callAction, waAction],
  },

  // ── Managed Services ──────────────────────────────────────────────
  {
    keys: [
      "managed",
      "managed services",
      "helpdesk",
      "help desk",
      "it support",
      "monitoring",
      "operations",
      "incident",
      "preventive maintenance",
      "resident engineer",
      "amc services",
      "outsource",
    ],
    response: `Our Managed IT Services include 24/7 helpdesk, infrastructure monitoring, incident & problem management, preventive maintenance, resident engineering, and quarterly reporting — all under a contractual SLA tailored to your environment.`,
    actions: [callAction, waAction],
  },

  // ── Pricing / Quote ───────────────────────────────────────────────
  {
    keys: [
      "pricing",
      "price",
      "cost",
      "quote",
      "how much",
      "rate",
      "tariff",
      "package",
      "plan",
      "budget",
    ],
    response: `We do not publish prices: they are discussed privately. Pricing depends on your infrastructure scope, coverage window, and site count. The quickest way to get a tailored quote is to reach us directly — our team typically turns around proposals within 24 hours.`,
    actions: [callAction, waAction],
  },

  // ── Contact ───────────────────────────────────────────────────────
  {
    keys: [
      "contact",
      "phone",
      "email",
      "reach",
      "call us",
      "get in touch",
      "speak to",
      "talk to",
      "reach out",
    ],
    response: `You can reach our team at:\n📞 ${company.phone}\n📧 ${company.emails.sales}\n\nOr drop us a WhatsApp — we respond quickly.`,
    actions: [callAction, waAction],
  },

  // ── Location / Cities ─────────────────────────────────────────────
  {
    keys: [
      "location",
      "where",
      "address",
      "karachi",
      "islamabad",
      "lahore",
      "multan",
      "faisalabad",
      "peshawar",
      "gilgit",
      "quetta",
      "pakistan",
      "office",
      "offices",
      "branch",
      "hub",
    ],
    response: `Our Head Office is in Karachi — ${company.address}. We also have offices in Islamabad and Lahore, with onsite field support in Multan, Faisalabad, Peshawar, Gilgit and Quetta.`,
    actions: [callAction, waAction],
  },

  // ── Working Hours ─────────────────────────────────────────────────
  {
    keys: [
      "hours",
      "working hours",
      "business hours",
      "open",
      "office hours",
      "timings",
      "schedule",
      "when",
      "available",
    ],
    response: `Our office is open Monday – Saturday, 9:00 AM – 7:00 PM (PKT). For mission-critical SLA contracts, our support desk is available 24/7 × 365.`,
    actions: [callAction, waAction],
  },

  // ── Partners / Vendors ────────────────────────────────────────────
  {
    keys: [
      "partner",
      "vendor",
      "brand",
      "microsoft",
      "red hat",
      "fujitsu",
      "certified",
      "alliance",
      "oem",
      "authorized",
    ],
    response: `We hold certified partnerships with Microsoft, Red Hat, HPE, Dell, Cisco, and Fujitsu — allowing us to deliver enterprise-grade infrastructure with full vendor support backing.`,
    actions: [callAction, waAction],
  },

  // ── About Company / Intro ─────────────────────────────────────────
  {
    keys: [
      "who are you",
      "about you",
      "about your company",
      "tell me about",
      "introduce yourself",
      "what is ai power",
      "what do you do",
      "your company",
      "company info",
      "company profile",
      "overview",
      "services you provide",
      "what you offer",
      "what can you do",
      "aipe",
      "ai power enterprises",
    ],
    response: `AI Power Enterprises is a Pakistan-based enterprise IT solutions company. We provide:\n\n• Data Centre Design & Build\n• Enterprise Servers & Storage\n• IP CCTV & Video Surveillance\n• Network Infrastructure & Cabling\n• Managed IT Services & Helpdesk\n• 24/7 SLA-backed Technical Support\n\nWe have 3 offices (Karachi, Islamabad and Lahore) with a 30-minute SLA response guarantee.`,
    actions: [callAction, waAction],
  },

  // ── Services List (generic) ───────────────────────────────────────
  {
    keys: [
      "services",
      "what services",
      "list of services",
      "service list",
      "all services",
      "your services",
      "what do you offer",
      "offerings",
      "solutions",
      "what solutions",
      "what do you sell",
    ],
    response: `Our core services:\n\n1. Data Centre Solutions\n2. Enterprise Servers & Compute\n3. SAN / NAS Storage & Backup\n4. Networking & Structured Cabling\n5. IP CCTV & Video Surveillance\n6. Managed IT Services & Helpdesk\n7. 24/7 SLA Support Contracts\n\nWhich service would you like to know more about?`,
    actions: [callAction, waAction],
  },

  // ── Experience / History ──────────────────────────────────────────
  {
    keys: [
      "experience",
      "how long",
      "since when",
      "founded",
      "established",
      "years",
      "history",
      "background",
      "how old",
      "track record",
      "how many years",
      "when did you start",
    ],
    response: `AI Power Enterprises was founded in ${company.founded}. Our engineering team brings 10+ years of hands-on experience in enterprise data centres, networking, and IT support operations across Pakistan. We have delivered projects for banks, industrial groups, and government organisations nationwide.`,
    actions: [callAction, waAction],
  },

  // ── Clients / Customers ───────────────────────────────────────────
  {
    keys: [
      "clients",
      "customers",
      "who do you work with",
      "references",
      "portfolio",
      "case study",
      "case studies",
      "past projects",
      "who have you worked",
      "your clients",
      "client list",
      "customer base",
      "who uses your services",
    ],
    response: `We serve enterprise clients across three main sectors:\n\n• Banking & Financial Services (BFSI)\n• Industrial & Manufacturing\n• Public Sector & Government\n\nOur clients include large corporates, multi-site enterprises, and organisations requiring mission-critical IT infrastructure. Visit our Clients page on the website for details.`,
    actions: [callAction, waAction],
  },

  // ── Emergency / Urgent / System Down ─────────────────────────────
  {
    keys: [
      "emergency",
      "urgent",
      "breakdown",
      "downtime",
      "system down",
      "not working",
      "failed",
      "failure",
      "help now",
      "critical issue",
      "server down",
      "network down",
      "internet down",
      "outage",
      "not responding",
      "crashed",
      "issue right now",
      "is down",
      "are down",
    ],
    response: `For urgent support, contact us immediately — our SLA desk is active 24/7 × 365.\n\nUnder our Mission-Critical SLA:\n• 30-minute initial response\n• Onsite intervention within 4 hours\n• Named escalation contacts\n\nCall or WhatsApp us right now!`,
    actions: [callAction, waAction],
  },

  // ── Installation / Deployment ─────────────────────────────────────
  {
    keys: [
      "install",
      "installation",
      "deploy",
      "deployment",
      "setup",
      "set up",
      "implementation",
      "configure",
      "commissioning",
      "integration",
      "new setup",
      "build",
      "new project",
      "new office",
    ],
    response: `We handle complete end-to-end implementation — site survey, design, procurement, installation, configuration, testing, and handover with full documentation. Our certified engineers have delivered projects across Pakistan covering data centres, networking, CCTV, and server infrastructure.`,
    actions: [callAction, waAction],
  },

  // ── Warranty / Quality Assurance ─────────────────────────────────
  {
    keys: [
      "warranty",
      "guarantee",
      "assurance",
      "quality",
      "iso",
      "accreditation",
      "fluke",
      "noc",
      "testing",
      "certified work",
    ],
    response: `All our installations come with manufacturer warranty backed by our certified vendor partnerships (HPE, Dell, Cisco, etc.). Network cabling is Fluke-certified. SLA contracts carry written response-time guarantees. We also offer AMC (Annual Maintenance Contract) packages for ongoing coverage.`,
    actions: [callAction, waAction],
  },

  // ── Field / Onsite Support ────────────────────────────────────────
  {
    keys: [
      "field engineer",
      "field support",
      "onsite",
      "on-site",
      "technician",
      "engineer visit",
      "site visit",
      "send engineer",
      "come to our office",
      "physical support",
      "in person",
    ],
    response: `Yes, we provide onsite field engineering support across Pakistan from our offices in Karachi, Islamabad and Lahore. Under our SLA contracts, a certified engineer can be dispatched to your site within 4 working hours of initial response. Call or WhatsApp us to schedule a visit.`,
    actions: [callAction, waAction],
  },

  // ── Greetings ─────────────────────────────────────────────────────
  {
    keys: [
      "hi",
      "hello",
      "hey",
      "good morning",
      "good afternoon",
      "good evening",
      "good night",
      "salam",
      "assalam",
      "aoa",
      "greetings",
      "howdy",
    ],
    response: `Hello! 👋 Welcome to AI Power Enterprises Support.\n\nI can help you with:\n• Our IT services & solutions\n• SLA & support contracts\n• Pricing & quotes\n• Office location & timings\n• Emergency support\n\nWhat would you like to know?`,
  },

  // ── Thanks / Positive acknowledgements ───────────────────────────
  {
    keys: [
      "thank you",
      "thanks",
      "thank",
      "great",
      "awesome",
      "perfect",
      "got it",
      "noted",
      "okay",
      "understood",
      "helpful",
      "that helps",
      "bye",
      "goodbye",
      "see you",
      "take care",
      "ok bye",
    ],
    response: `You are welcome! 😊 If you need anything else — quotes, technical support, or more information about our services — feel free to ask anytime. You can also reach us directly on call or WhatsApp.`,
    actions: [callAction, waAction],
  },
];

// ─── Matching ─────────────────────────────────────────────────────
// Keywords match whole words only (with an optional plural), so "want" never
// matches "wan" and "which" never matches "hi".
const normalise = (value: string) =>
  ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

const hasTerm = (query: string, keyword: string) => {
  const term = normalise(keyword).trimEnd();
  return query.includes(`${term} `) || query.includes(`${term}s `);
};

// Small talk only wins when nothing more specific was asked.
const isSmallTalk = (keys: string[]) => keys.includes("hello") || keys.includes("thanks");

export const fallbackResponse = `Thanks for reaching out! For detailed information on that topic, our technical team is best placed to help — feel free to call or WhatsApp us directly.`;

export function localAnswer(userQuery: string): { text: string; actions?: BotAction[] } {
  const query = normalise(userQuery);

  const faq = chatbotFaqs.find((item) => normalise(item.question) === query);
  if (faq) return { text: faq.answer, actions: [callAction, waAction] };

  let best: (typeof keywordMatrix)[number] | undefined;
  let bestScore = 0;
  for (const entry of keywordMatrix) {
    // Longer phrases are more specific, so they score higher.
    const words = entry.keys
      .filter((keyword) => hasTerm(query, keyword))
      .reduce((total, keyword) => total + normalise(keyword).trim().split(" ").length, 0);
    const score = isSmallTalk(entry.keys) ? words * 0.1 : words;
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }

  if (!best) return { text: fallbackResponse, actions: [callAction, waAction] };
  return { text: best.response, ...(best.actions ? { actions: best.actions } : {}) };
}
