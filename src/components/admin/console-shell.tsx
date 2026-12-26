"use client";

/**
 * Sidebar and top bar. The dashboard's address arrives as a prop from the server, so it is never
 * written into the browser bundle.
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BadgePercent,
  BellRing,
  Boxes,
  CalendarClock,
  FileText,
  FolderTree,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Server,
  Settings,
  ShoppingCart,
  Ticket,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import logo from "@/assets/logo.png";
import { adminSignOut } from "@/app/admin/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface Item {
  label: string;
  href: string;
  icon?: LucideIcon;
  children?: Item[];
}

const NAV: Item[] = [
  { label: "Dashboard", href: "", icon: LayoutDashboard },
  { label: "Products", href: "products", icon: Package },
  { label: "Servers", href: "servers", icon: Server },
  { label: "Services", href: "services", icon: Wrench },
  { label: "Categories", href: "categories", icon: FolderTree },
  { label: "Orders", href: "orders", icon: ShoppingCart },
  { label: "Invoices", href: "invoices", icon: ReceiptText },
  { label: "Customers", href: "customers", icon: Users },
  { label: "Coupons", href: "coupons", icon: BadgePercent },
  { label: "Tickets", href: "tickets", icon: Ticket },
  { label: "SLA Expiry", href: "sla", icon: CalendarClock },
  { label: "Inventory Alerts", href: "inventory", icon: Boxes },
  { label: "Enquiries", href: "enquiries", icon: Inbox },
  { label: "Notifications", href: "notifications", icon: BellRing },
  {
    label: "Content",
    href: "content",
    icon: FileText,
    children: [
      { label: "Blog", href: "blog" },
      { label: "Partners", href: "partners" },
      { label: "Clients", href: "clients" },
      { label: "FAQs", href: "faqs" },
      { label: "Homepage sections", href: "sections" },
    ],
  },
  { label: "Settings", href: "settings", icon: Settings },
];

function Nav({ base, onNavigate }: { base: string; onNavigate?: () => void }) {
  // Behind the rewrite the router may report either the public or the internal address.
  const pathname = usePathname();
  const tail = pathname.split("/console")[1]?.split("/")[1] ?? "";

  const link = (item: Item, nested = false) => {
    const active = tail === item.href;
    const Icon = item.icon;
    return (
      <Link
        href={item.href ? `${base}/${item.href}` : base}
        prefetch={false}
        {...(onNavigate && { onClick: onNavigate })}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
          nested && "py-1.5 pl-10 text-[13px]",
          active
            ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
        {item.label}
      </Link>
    );
  };

  return (
    <nav aria-label="Dashboard">
      <ul className="space-y-0.5">
        {NAV.map((item) => (
          <li key={item.label}>
            {link(item)}
            {item.children && (
              <ul className="mt-0.5 space-y-0.5">
                {item.children.map((child) => (
                  <li key={child.href}>{link(child, true)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

const Brand = () => (
  <span className="flex items-center gap-2.5 px-2">
    <Image src={logo} alt="" width={32} height={32} className="h-8 w-auto object-contain" />
    <span className="font-display text-sm font-bold tracking-wide">Console</span>
  </span>
);

export function ConsoleShell({
  base,
  adminName,
  children,
}: {
  base: string;
  adminName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border/60 bg-card p-3 lg:flex print:hidden">
        <div className="py-2">
          <Brand />
        </div>
        <Nav base={base} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/60 bg-background/90 px-4 py-2.5 backdrop-blur-xl sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 rounded-full lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-72 overflow-y-auto p-3"
                aria-describedby={undefined}
              >
                <SheetTitle className="py-2">
                  <Brand />
                </SheetTitle>
                <Nav base={base} onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <span className="truncate text-sm font-semibold" title={adminName}>
              {adminName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action={adminSignOut}>
              <Button type="submit" variant="outline" className="h-11 rounded-full px-4">
                <LogOut aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </Button>
            </form>
          </div>
        </header>
        <main id="main-content" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
