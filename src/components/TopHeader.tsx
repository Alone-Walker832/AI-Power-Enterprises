import { Phone, Mail, MapPin } from "lucide-react";
import { company, mailtoLink } from "@/data/companyData";
import type { Contact } from "@/lib/public-map";

export function TopHeader({ contact }: { contact: Contact }) {
  return (
    <div className="sticky top-0 z-50 h-8 bg-[#2C3196] text-white border-b border-slate-800">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
        {/* Left: Contact Info */}
        <div className="flex items-center gap-2 sm:gap-4 flex-nowrap">
          <a
            href={contact.telHref}
            className="flex items-center gap-1 sm:gap-1.5 hover:text-sky-300 transition-colors text-[10px] sm:text-sm"
          >
            <Phone className="size-3 sm:size-3.5 shrink-0" />
            <span className="whitespace-nowrap">{contact.phone}</span>
          </a>

          <span className="hidden sm:block h-3 w-px bg-white/20" />

          <a
            href={mailtoLink(contact.emailInfo)}
            className="hidden xs:flex items-center gap-1 sm:gap-1.5 hover:text-sky-300 transition-colors text-[10px] sm:text-sm min-[480px]:flex"
          >
            <Mail className="size-3 sm:size-3.5 shrink-0" />
            <span className="whitespace-nowrap">{contact.emailInfo}</span>
          </a>

          <span className="hidden sm:block h-3 w-px bg-white/20" />

          <span className="hidden sm:flex items-center gap-1 sm:gap-1.5 text-slate-300 text-[10px] sm:text-sm">
            <MapPin className="size-3 sm:size-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {company.addressParts.city}, {company.addressParts.countryName}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
