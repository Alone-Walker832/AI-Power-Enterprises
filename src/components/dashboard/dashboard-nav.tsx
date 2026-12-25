"use client";

import Link from "next/link";
import { Heart, LayoutDashboard, Package, ShoppingCart, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "Orders", icon: Package },
  { href: "/dashboard/cart", label: "Cart", icon: ShoppingCart },
  { href: "/dashboard/wishlist", label: "Wishlist", icon: Heart },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="md:w-52 md:shrink-0 print:hidden">
      {/* Phones get equal columns, so no tab is ever pushed off the screen. */}
      <ul className="grid auto-cols-fr grid-flow-col gap-1 md:flex md:flex-col">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          // A section stays marked on its inner pages.
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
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
