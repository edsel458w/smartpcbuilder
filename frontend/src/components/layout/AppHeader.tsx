import { Menu } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { Button, ButtonLink } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { NAV_ITEMS } from "./navigation";

export function AppHeader() {
  const { pathname } = useLocation();
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface">
      <div className="mx-auto flex h-(--header-height) max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 xl:px-8">
        <Link to="/" className="flex min-h-11 items-center gap-2.5 font-bold">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            width={32}
            height={32}
          />
          Smart PC Builder
        </Link>

        <nav aria-label="Navigasi utama" className="hidden h-full lg:block">
          <ul className="flex h-full gap-6">
            {NAV_ITEMS.map(({ to, label, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className="flex h-full items-center gap-2 border-y-4 border-transparent text-label text-text-secondary transition-colors duration-150 hover:text-text aria-[current=page]:border-b-primary aria-[current=page]:text-text"
                >
                  <Icon aria-hidden className="size-5" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Lebar tetap agar navigasi tidak bergeser ketika CTA hanya tampil di Beranda. */}
        <div className="hidden w-36 justify-end lg:flex">
          {pathname === "/" && (
            <ButtonLink to="/builder">Mulai merakit</ButtonLink>
          )}
        </div>

        {/* key: navigasi lewat tombol kembali browser juga menutup menu. */}
        <MobileMenu key={pathname} />
      </div>
    </header>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <Button
        variant="ghost"
        aria-label="Buka menu"
        onClick={() => setOpen(true)}
      >
        <Menu aria-hidden />
      </Button>
      <Dialog
        variant="drawer"
        title="Menu"
        open={open}
        onClose={() => setOpen(false)}
      >
        <nav aria-label="Navigasi utama">
          <ul className="grid gap-1">
            {NAV_ITEMS.map(({ to, label, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center gap-3 rounded-r-input border-l-4 border-transparent px-3 text-text-secondary hover:bg-surface-muted aria-[current=page]:border-primary aria-[current=page]:bg-surface-muted aria-[current=page]:font-semibold aria-[current=page]:text-text"
                >
                  <Icon aria-hidden className="size-5" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </Dialog>
    </div>
  );
}
