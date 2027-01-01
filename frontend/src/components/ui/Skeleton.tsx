/** Placeholder visual; beri `aria-busy` pada wadah yang sedang memuat. */
export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-input bg-border ${className}`}
    />
  );
}
