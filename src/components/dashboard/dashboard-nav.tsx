"use client";

import Link from "next/link";
import {
  Bell,
  Heart,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Package,
  ReceiptText,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "Orders", icon: Package },
  { href: "/dashboard/cart", label: "Cart", icon: ShoppingCart },
  { href: "/dashboard/wishlist", label: "Wishlist", icon: Heart },
  { href: "/dashboard/licenses", label: "Licenses", icon: KeyRound },
  { href: "/dashboard/invoices", label: "Invoices", icon: ReceiptText },
  { href: "/dashboard/support", label: "Support", icon: LifeBuoy },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  // Phones reach this one with the bell in the header.
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell, wideOnly: true },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="md:w-52 md:shrink-0 print:hidden">
      {/* Phones get two rows of four equal columns, so no tab is ever pushed off the screen. */}
      <ul className="grid grid-cols-4 gap-1 md:flex md:flex-col">
        {ITEMS.map(({ href, label, icon: Icon, wideOnly }) => {
          // A section stays marked on its inner pages.
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href} className={wideOnly ? "hidden md:block" : "min-w-0"}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium whitespace-nowrap transition-colors md:flex-row md:gap-2.5 md:px-4 md:py-2.5 md:text-sm",
                  active
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
