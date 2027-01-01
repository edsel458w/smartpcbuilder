import { useEffect, useRef } from "react";
import {
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigation,
} from "react-router";
import { AppHeader } from "./AppHeader";
import { Footer } from "./Footer";

export function MainLayout() {
  const { pathname } = useLocation();
  const loadingPage = useNavigation().state === "loading";
  const mainRef = useRef<HTMLElement>(null);
  const lastPathname = useRef(pathname);

  // Pindahkan fokus ke judul setelah navigasi, tetapi tidak pada muat pertama.
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    mainRef.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#konten"
        className="sr-only z-20 rounded-input bg-surface px-4 py-3 text-label text-link focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Lewati ke konten
      </a>
      <AppHeader />
      {loadingPage && (
        <p
          role="status"
          className="fixed inset-x-0 top-(--header-height) z-10 bg-info-bg px-4 py-1 text-center text-label text-info-text"
        >
          Memuat halaman…
        </p>
      )}
      {import.meta.env.VITE_API_MODE === "fixture" && (
        <aside
          aria-label="Mode data"
          className="bg-warning-bg px-4 py-2 text-center text-label text-warning-text"
        >
          MODE DEMO / DATA SINTETIS
        </aside>
      )}
      <main
        ref={mainRef}
        id="konten"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 outline-none sm:px-6 xl:px-8"
      >
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
