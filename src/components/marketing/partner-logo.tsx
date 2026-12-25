import Image from "next/image";
import type { Partner } from "@/lib/public-data";
import { cn } from "@/lib/utils";

/** A partner's logo on a white plate, so dark artwork stays readable in the dark theme. */
export function PartnerLogo({
  partner,
  alt,
  className,
}: {
  partner: Pick<Partner, "name" | "logo">;
  alt?: string;
  className?: string;
}) {
  // Some logo files are square or padded: crop or enlarge them so the name stays readable.
  const first = partner.name.split(" ")[0]!.toLowerCase();
  const fit =
    first === "hewlett"
      ? "object-cover"
      : first === "microsoft"
        ? "scale-125 object-contain"
        : "object-contain";
  return (
    <span
      className={cn(
        "relative inline-flex h-12 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1",
        first === "hewlett" && "p-0",
        className,
      )}
    >
      {partner.logo ? (
        <Image
          src={partner.logo}
          alt={alt ?? `${partner.name} — technology partner`}
          width={160}
          height={80}
          sizes="96px"
          className={cn("size-full", fit)}
        />
      ) : (
        <span className="truncate text-xs font-bold text-[#0a192f]">{partner.name}</span>
      )}
    </span>
  );
}
