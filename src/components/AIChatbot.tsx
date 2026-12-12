import { useState, useEffect, useRef } from "react";
import { Bot, Send, X, Sparkles, RefreshCw, MessageSquare, Phone, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { chatbotFaqs, company, whatsappLink, telLink } from "@/data/companyData";
import { cn } from "@/lib/utils";

import logo from "@/assets/logo.png";

type BotAction = {
  label: string;
  href: string;
  icon: "phone" | "whatsapp";
};

type Message = {
  id: string;
  role: "bot" | "user";
  text: string;
  time: string;
  actions?: BotAction[];
};

const getFormattedTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const callAction: BotAction = { label: "Call Now", href: telLink(), icon: "phone" };
const waAction: BotAction = {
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
  // ── SLA / Contracts ──────────────────────────────────────────────
  {
    keys: [
      "sla", "response time", "maintenance contract", "amc", "30 min", "30-min",
      "contract", "support contract", "coverage window", "repair time", "escalation",
      "mission critical", "business critical",
    ],
    response: `Our SLA guarantees a 30-minute initial response, 24/7 × 365 coverage, and part replacement within 4 working hours. We operate 8 technical hubs nationwide — from Karachi to Islamabad, Lahore, Multan, Faisalabad, Peshawar, Gilgit and Quetta.`,
    actions: [callAction, waAction],
  },

  // ── CCTV ─────────────────────────────────────────────────────────
  {
    keys: [
      "cctv", "camera", "surveillance", "ip camera", "nvr", "dvr",
      "video surveillance", "security camera", "hikvision", "dahua",
      "axis", "bosch", "vms", "command room", "ptz",
    ],
    response: `We design, install, and maintain enterprise IP CCTV systems — from site assessment and camera placement to network video transmission, NVR/SAN storage, command rooms, and 24/7 SLA-backed preventive maintenance across Pakistan.`,
    actions: [callAction, waAction],
  },

  // ── Servers ───────────────────────────────────────────────────────
  {
    keys: [
      "server", "rack", "blade", "hpe", "proliant", "dell", "poweredge",
      "cisco ucs", "fujitsu", "compute", "processor", "cpu", "virtualization",
      "vmware", "hyper-v", "esxi", "openshift",
    ],
    response: `We supply and support HPE ProLiant, Dell PowerEdge, Cisco UCS and Fujitsu enterprise servers — including rack, blade and engineered compute platforms. We cover the full lifecycle from sizing and deployment to 24/7 SLA-backed hardware support.`,
    actions: [callAction, waAction],
  },

  // ── Data Centre ───────────────────────────────────────────────────
  {
    keys: [
      "data center", "data centre", "datacenter", "server room", "rack room",
      "crac", "ups", "power distribution", "dcim", "tia-942", "cooling",
      "hot aisle", "cold aisle", "containment", "pdu",
    ],
    response: `We build end-to-end data centre environments — TIA-942 design, server racks, structured cabling, UPS, precision CRAC cooling, DCIM monitoring, and 24/7 operations support. We serve organisations in Karachi, Islamabad, Lahore and across Pakistan.`,
    actions: [callAction, waAction],
  },

  // ── Networking ────────────────────────────────────────────────────
  {
    keys: [
      "network", "switch", "router", "wi-fi", "wifi", "wireless", "access point",
      "cabling", "cable", "cat6", "fibre", "fiber", "lan", "wan", "vlan",
      "firewall", "vpn", "fortinet", "aruba", "cisco", "structured cabling",
    ],
    response: `We deploy structured cabling (Cat6/Cat6A/fibre), enterprise routing & switching, corporate Wi-Fi, next-gen firewalls, and VPN — from site assessment to commissioning. All installations are Fluke-certified and supported with a 30-minute SLA.`,
    actions: [callAction, waAction],
  },

  // ── Storage / Backup / DR ─────────────────────────────────────────
  {
    keys: [
      "storage", "san", "nas", "backup", "disk", "array", "hard drive", "hdd",
      "raid", "replication", "snapshot", "netapp", "pure storage", "veeam",
      "disaster recovery", "ransomware", "all-flash", "nvme", "lto", "tape",
    ],
    response: `We design SAN, NAS, all-flash and hybrid storage arrays, plus ransomware-resilient backup with air-gapped copies, immutable backups, and disaster recovery with tested runbooks. Supported 24/7 from our 8 nationwide hubs.`,
    actions: [callAction, waAction],
  },

  // ── Managed Services ──────────────────────────────────────────────
  {
    keys: [
      "managed", "managed services", "helpdesk", "help desk", "it support",
      "monitoring", "operations", "incident", "preventive maintenance",
      "resident engineer", "amc services", "outsource",
    ],
    response: `Our Managed IT Services include 24/7 helpdesk, infrastructure monitoring, incident & problem management, preventive maintenance, resident engineering, and quarterly reporting — all under a contractual SLA tailored to your environment.`,
    actions: [callAction, waAction],
  },

  // ── Pricing / Quote ───────────────────────────────────────────────
  {
    keys: [
      "pricing", "price", "cost", "quote", "how much", "rate", "tariff",
      "package", "plan", "budget",
    ],
    response: `Pricing depends on your infrastructure scope, coverage window, and site count. The quickest way to get a tailored quote is to reach us directly — our team typically turns around proposals within 24 hours.`,
    actions: [callAction, waAction],
  },

  // ── Contact ───────────────────────────────────────────────────────
  {
    keys: [
      "contact", "phone", "email", "reach", "call us", "get in touch",
      "speak to", "talk to", "reach out",
    ],
    response: `You can reach our team at:\n📞 ${company.phone}\n📧 ${company.emails.sales}\n\nOr drop us a WhatsApp — we respond quickly.`,
    actions: [callAction, waAction],
  },

  // ── Location / Cities ─────────────────────────────────────────────
  {
    keys: [
      "location", "where", "address", "karachi", "islamabad", "lahore",
      "multan", "faisalabad", "peshawar", "gilgit", "quetta", "pakistan",
      "office", "branch", "hub",
    ],
    response: `AI Power Enterprises is headquartered in Karachi — ${company.address}. We operate technical hubs in Islamabad, Lahore, Multan, Faisalabad, Peshawar, Gilgit and Quetta for onsite field support.`,
    actions: [callAction, waAction],
  },

  // ── Working Hours ─────────────────────────────────────────────────
  {
    keys: [
      "hours", "working hours", "business hours", "open", "office hours",
      "timings", "schedule", "when", "available",
    ],
    response: `Our office is open Monday – Saturday, 9:00 AM – 7:00 PM (PKT). For mission-critical SLA contracts, our support desk is available 24/7 × 365.`,
    actions: [callAction, waAction],
  },

  // ── Partners / Vendors ────────────────────────────────────────────
  {
    keys: [
      "partner", "vendor", "microsoft", "red hat", "fujitsu",
      "certified", "alliance", "oem", "authorized",
    ],
    response: `We hold certified partnerships with Microsoft, Red Hat, HPE, Dell, Cisco, and Fujitsu — allowing us to deliver enterprise-grade infrastructure with full vendor support backing.`,
    actions: [callAction, waAction],
  },

  // ── About Company / Intro ─────────────────────────────────────────
  {
    keys: [
      "who are you", "about you", "about your company", "tell me about",
      "introduce yourself", "what is ai power", "what do you do",
      "your company", "company info", "company profile", "overview",
      "services you provide", "what you offer", "what can you do",
      "aipe", "ai power enterprises",
    ],
    response: `AI Power Enterprises is a Pakistan-based enterprise IT solutions company. We provide:\n\n• Data Centre Design & Build\n• Enterprise Servers & Storage\n• IP CCTV & Video Surveillance\n• Network Infrastructure & Cabling\n• Managed IT Services & Helpdesk\n• 24/7 SLA-backed Technical Support\n\nWe operate 8 nationwide hubs with a 30-minute SLA response guarantee.`,
    actions: [callAction, waAction],
  },

  // ── Services List (generic) ───────────────────────────────────────
  {
    keys: [
      "services", "what services", "list of services", "service list",
      "all services", "your services", "what do you offer", "offerings",
      "solutions", "what solutions", "what do you sell",
    ],
    response: `Our core services:\n\n1. Data Centre Solutions\n2. Enterprise Servers & Compute\n3. SAN / NAS Storage & Backup\n4. Networking & Structured Cabling\n5. IP CCTV & Video Surveillance\n6. Managed IT Services & Helpdesk\n7. 24/7 SLA Support Contracts\n\nWhich service would you like to know more about?`,
    actions: [callAction, waAction],
  },

  // ── Experience / History ──────────────────────────────────────────
  {
    keys: [
      "experience", "how long", "since when", "founded", "established",
      "years", "history", "background", "how old", "track record",
      "how many years", "when did you start",
    ],
    response: `AI Power Enterprises was founded in ${company.founded}. Our engineering team brings 10+ years of hands-on experience in enterprise data centres, networking, and IT support operations across Pakistan. We have delivered projects for banks, industrial groups, and government organisations nationwide.`,
    actions: [callAction, waAction],
  },

  // ── Clients / Customers ───────────────────────────────────────────
  {
    keys: [
      "clients", "customers", "who do you work with", "references",
      "portfolio", "case study", "case studies", "past projects",
      "who have you worked", "your clients", "client list", "customer base",
      "who uses your services",
    ],
    response: `We serve enterprise clients across three main sectors:\n\n• Banking & Financial Services (BFSI)\n• Industrial & Manufacturing\n• Public Sector & Government\n\nOur clients include large corporates, multi-site enterprises, and organisations requiring mission-critical IT infrastructure. Visit our Clients page on the website for details.`,
    actions: [callAction, waAction],
  },

  // ── Emergency / Urgent / System Down ─────────────────────────────
  {
    keys: [
      "emergency", "urgent", "breakdown", "downtime", "system down",
      "not working", "failed", "failure", "help now", "critical issue",
      "server down", "network down", "internet down", "outage",
      "not responding", "crashed", "issue right now",
    ],
    response: `For urgent support, contact us immediately — our SLA desk is active 24/7 × 365.\n\nUnder our Mission-Critical SLA:\n• 30-minute initial response\n• Onsite intervention within 4 hours\n• Named escalation contacts\n\nCall or WhatsApp us right now!`,
    actions: [callAction, waAction],
  },

  // ── Installation / Deployment ─────────────────────────────────────
  {
    keys: [
      "install", "installation", "deploy", "deployment", "setup", "set up",
      "implementation", "configure", "commissioning", "integration",
      "new setup", "build", "new project", "new office",
    ],
    response: `We handle complete end-to-end implementation — site survey, design, procurement, installation, configuration, testing, and handover with full documentation. Our certified engineers have delivered projects across Pakistan covering data centres, networking, CCTV, and server infrastructure.`,
    actions: [callAction, waAction],
  },

  // ── Warranty / Quality Assurance ─────────────────────────────────
  {
    keys: [
      "warranty", "guarantee", "assurance", "quality", "iso",
      "accreditation", "fluke", "noc", "testing", "certified work",
    ],
    response: `All our installations come with manufacturer warranty backed by our certified vendor partnerships (HPE, Dell, Cisco, etc.). Network cabling is Fluke-certified. SLA contracts carry written response-time guarantees. We also offer AMC (Annual Maintenance Contract) packages for ongoing coverage.`,
    actions: [callAction, waAction],
  },

  // ── Field / Onsite Support ────────────────────────────────────────
  {
    keys: [
      "field engineer", "field support", "onsite", "on-site", "technician",
      "engineer visit", "site visit", "send engineer", "come to our office",
      "physical support", "in person",
    ],
    response: `Yes, we provide onsite field engineering support across Pakistan through our 8 regional hubs. Under our SLA contracts, a certified engineer can be dispatched to your site within 4 working hours of initial response. Call or WhatsApp us to schedule a visit.`,
    actions: [callAction, waAction],
  },

  // ── Greetings ─────────────────────────────────────────────────────
  {
    keys: [
      "hi", "hello", "hey", "good morning", "good afternoon",
      "good evening", "good night", "salam", "assalam", "aoa",
      "greetings", "howdy",
    ],
    response: `Hello! 👋 Welcome to AI Power Enterprises Support.\n\nI can help you with:\n• Our IT services & solutions\n• SLA & support contracts\n• Pricing & quotes\n• Office location & timings\n• Emergency support\n\nWhat would you like to know?`,
  },

  // ── Thanks / Positive acknowledgements ───────────────────────────
  {
    keys: [
      "thank you", "thanks", "thank", "great", "awesome", "perfect",
      "got it", "noted", "okay", "understood", "helpful", "that helps",
      "bye", "goodbye", "see you", "take care", "ok bye",
    ],
    response: `You are welcome! 😊 If you need anything else — quotes, technical support, or more information about our services — feel free to ask anytime. You can also reach us directly on call or WhatsApp.`,
    actions: [callAction, waAction],
  },
];

const initialMessages: Message[] = [
  {
    id: "init-0",
    role: "bot",
    text: "Hello! Welcome to AI Power Enterprises. How can I help with your IT infrastructure today?",
    time: getFormattedTime(),
  },
];

export function AIChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (open) scrollToBottom();
  }, [messages, isTyping, open]);

  const processQuery = (userQuery: string) => {
    // Input sanitization
    const sanitized = userQuery.trim().slice(0, 500);
    if (!sanitized || isTyping) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      text: sanitized,
      time: getFormattedTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setHasInteracted(true);
    setIsTyping(true);

    setTimeout(() => {
      const lowerQuery = sanitized.toLowerCase();

      // 1. Try exact FAQ match first
      const matchedFaq = chatbotFaqs.find(
        (faq) =>
          lowerQuery.includes(faq.question.toLowerCase().split(" ").slice(0, 4).join(" ")) ||
          faq.question.toLowerCase().includes(lowerQuery),
      );

      if (matchedFaq) {
        const botMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "bot",
          text: matchedFaq.answer,
          time: getFormattedTime(),
          actions: [callAction, waAction],
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
        return;
      }

      // 2. Keyword matrix match
      const matched = keywordMatrix.find((entry) =>
        entry.keys.some((kw) => lowerQuery.includes(kw)),
      );

      const botMsg: Message = matched
        ? {
            id: (Date.now() + 1).toString(),
            role: "bot",
            text: matched.response,
            time: getFormattedTime(),
            ...(matched.actions ? { actions: matched.actions } : {}),
          }
        : {
            id: (Date.now() + 1).toString(),
            role: "bot",
            text: `Thanks for reaching out! For detailed information on that topic, our technical team is best placed to help — feel free to call or WhatsApp us directly.`,
            time: getFormattedTime(),
            actions: [callAction, waAction],
          };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 600);
  };

  const handleReset = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: "bot",
        text: "Conversation restarted. Select a topic below or type your question.",
        time: getFormattedTime(),
      },
    ]);
    setHasInteracted(false);
  };

  return (
    <>
      {/* ─── Floating Trigger Button ─── */}
      {!open && (
        <Button
          onClick={() => setOpen(true)}
          aria-label="Open AI Assistant"
          className="group fixed bottom-[5.75rem] right-6 z-40 flex h-12 min-h-[48px] items-center gap-2.5 rounded-full border border-primary/30 bg-gradient-to-r from-primary to-primary/90 px-4 font-sans text-xs font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-xl hover:shadow-primary/40 active:scale-95"
        >
          <div className="relative flex items-center justify-center">
            <Bot className="size-4.5 transition-transform duration-300 group-hover:rotate-12" />
            <span className="absolute -top-1 -right-1 flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
          </div>
          <span className="tracking-wide">Ask AI Assistant</span>
          <Sparkles className="size-3.5 text-primary-foreground/80 opacity-80 group-hover:animate-spin" />
        </Button>
      )}

      {/* ─── Chat Widget Window ─── */}
      {open && (
        <div
          role="dialog"
          aria-label="AI Assistant Window"
          className="fixed bottom-[5.75rem] right-6 z-50 w-[min(22rem,calc(100vw-2rem))] h-[min(32rem,85svh)] animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <div className="relative h-full w-full rounded-2xl p-[2px] bg-gradient-to-r from-primary via-purple-500 to-primary bg-[length:300%_300%] animate-border-spin">
            <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-background/95 backdrop-blur-xl dark:bg-card/95 shadow-2xl shadow-primary/20">

              {/* Header */}
              <div className="flex items-center justify-between border-b border-primary/20 bg-gradient-to-r from-primary/5 via-background to-primary/5 px-4 py-3 backdrop-blur-sm shrink-0">
                <div className="flex items-center gap-3">
                  <div className="relative flex size-10 items-center justify-center rounded-xl from-primary/20 to-primary/5 p-1 ring-2 ring-primary/20">
                    <img
                      src={logo}
                      alt="AI Power Enterprises"
                      className="h-full w-full rounded-lg object-contain"
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-background" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-bold text-foreground">
                        AI Power Support
                      </span>
                      <Sparkles className="size-3 text-primary animate-pulse" />
                    </div>
                    <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                      24/7 Automated SLA
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleReset}
                    className="size-8 rounded-lg text-muted-foreground transition-all hover:bg-primary/10 hover:text-primary"
                    title="Reset Conversation"
                  >
                    <RefreshCw className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setOpen(false)}
                    className="size-8 rounded-lg text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
                    title="Close Chat"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 px-4 py-3 [&>div]:block">
                <div className="space-y-3">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={cn(
                        "flex flex-col gap-1 max-w-[90%]",
                        message.role === "user" ? "ml-auto items-end" : "items-start",
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-2.5 text-sm font-normal leading-relaxed shadow-sm whitespace-pre-line",
                          message.role === "user"
                            ? "rounded-tr-xs bg-primary text-primary-foreground"
                            : "rounded-tl-xs border border-primary/10 bg-muted/50 text-foreground backdrop-blur-sm",
                        )}
                      >
                        {message.text}
                      </div>

                      {/* Action Buttons */}
                      {message.role === "bot" && message.actions && message.actions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-0.5">
                          {message.actions.map((action) => (
                            <a
                              key={action.label}
                              href={action.href}
                              target={action.icon === "whatsapp" ? "_blank" : undefined}
                              rel={action.icon === "whatsapp" ? "noopener noreferrer" : undefined}
                              className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold text-primary transition-all hover:bg-primary hover:text-primary-foreground hover:border-primary"
                            >
                              {action.icon === "phone" ? (
                                <Phone className="size-3" />
                              ) : (
                                <MessageCircle className="size-3" />
                              )}
                              {action.label}
                            </a>
                          ))}
                        </div>
                      )}

                      <span className="px-1 text-[10px] text-muted-foreground/50">
                        {message.time}
                      </span>
                    </div>
                  ))}

                  {isTyping && (
                    <div className="flex items-center gap-1.5 max-w-[80%] rounded-2xl rounded-tl-xs border border-primary/10 bg-muted/50 px-4 py-2.5 text-sm backdrop-blur-sm">
                      <span className="size-2 animate-bounce rounded-full bg-primary/80 [animation-delay:-0.32s]" />
                      <span className="size-2 animate-bounce rounded-full bg-primary/80 [animation-delay:-0.16s]" />
                      <span className="size-2 animate-bounce rounded-full bg-primary/80" />
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Bottom Area */}
              <div className="border-t border-primary/10 bg-gradient-to-b from-background to-primary/5 p-3 backdrop-blur-sm shrink-0">
                {!hasInteracted ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 px-1 text-[10px] font-semibold text-muted-foreground">
                      <MessageSquare className="size-3.5 text-primary" />
                      <span>Quick Questions:</span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {chatbotFaqs.slice(0, 5).map((faq) => (
                        <button
                          key={faq.question}
                          type="button"
                          onClick={() => processQuery(faq.question)}
                          className="group flex items-center justify-between rounded-xl border border-primary/10 bg-background/80 px-3 py-2 text-left text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary active:scale-[0.98]"
                        >
                          <span className="line-clamp-1">{faq.question}</span>
                          <Send className="size-3 shrink-0 opacity-30 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      processQuery(inputValue);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value.slice(0, 500))}
                      maxLength={500}
                      placeholder="Ask a question..."
                      className="flex-1 rounded-full border border-primary/20 bg-background px-4 py-2 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={!inputValue.trim() || isTyping}
                      className="size-9 shrink-0 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-primary/40 active:scale-95 disabled:opacity-50"
                    >
                      <Send className="size-4" />
                    </Button>
                  </form>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}
