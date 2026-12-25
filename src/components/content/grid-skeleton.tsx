/** Placeholder of a listing page while it is being read. */
export function GridSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label}>
      <div className="hero-surface border-b border-hero-border">
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-3 w-32 rounded bg-hero-foreground/10" />
          <div className="h-10 w-full max-w-md rounded-xl bg-hero-foreground/10" />
          <div className="h-4 w-full max-w-lg rounded bg-hero-foreground/10" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="animate-pulse rounded-2xl border border-border/70 bg-card">
            <div className="aspect-[4/3] rounded-t-2xl bg-muted" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-1/2 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
