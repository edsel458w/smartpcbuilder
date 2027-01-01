import { Link } from "react-router";
import { NAV_ITEMS } from "./navigation";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-6 sm:px-6 xl:px-8">
        <div>
          <p className="font-semibold">Smart PC Builder</p>
          <p className="text-label font-normal text-text-muted">
            Tugas besar IFB305 Kecerdasan Buatan, Informatika Itenas
          </p>
        </div>
        <nav aria-label="Navigasi footer">
          <ul className="flex flex-wrap gap-x-6">
            {NAV_ITEMS.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="inline-flex min-h-11 items-center text-label text-link hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
