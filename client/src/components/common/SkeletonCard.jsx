export default function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-[var(--bg-cream)]" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-20 rounded bg-[var(--bg-beige)]" />
        <div className="h-5 w-3/4 rounded bg-[var(--bg-beige)]" />
        <div className="h-4 w-1/2 rounded bg-[var(--bg-cream)]" />
        <div className="pt-2 flex justify-between items-center">
          <div className="h-5 w-24 rounded bg-[var(--bg-beige)]" />
          <div className="h-9 w-24 rounded-lg bg-[var(--bg-beige)]" />
        </div>
      </div>
    </div>
  );
}
