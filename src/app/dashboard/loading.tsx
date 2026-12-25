export default function Loading() {
  return (
    <div role="status" aria-label="Loading your account" className="animate-pulse space-y-5">
      <div className="h-8 w-48 rounded-xl bg-muted" />
      <div className="h-32 rounded-3xl bg-muted" />
      <div className="h-32 rounded-3xl bg-muted" />
    </div>
  );
}
