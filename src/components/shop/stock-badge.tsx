import { stockState, type StockTone } from "@/lib/public-map";
import { cn } from "@/lib/utils";

const TONES: Record<StockTone, { box: string; dot: string }> = {
  in: { box: "border-emerald-500/30 bg-emerald-500/10", dot: "bg-emerald-500" },
  low: { box: "border-amber-500/40 bg-amber-500/10", dot: "bg-amber-500" },
  out: { box: "border-destructive/40 bg-destructive/10", dot: "bg-destructive" },
  ask: { box: "border-border bg-muted/60", dot: "bg-muted-foreground" },
};

export function StockBadge({ stock, className }: { stock: number | null; className?: string }) {
  const { tone, label } = stockState(stock);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold text-foreground",
        TONES[tone].box,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", TONES[tone].dot)} aria-hidden="true" />
      {label}
    </span>
  );
}
