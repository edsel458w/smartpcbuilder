import { Skeleton } from "../components/ui/Skeleton";

export function PageFallback() {
  return (
    <div aria-busy className="grid gap-8">
      <span className="sr-only">Memuat halaman</span>
      <Skeleton className="h-9 w-60" />
      <Skeleton className="h-90 w-full" />
    </div>
  );
}
