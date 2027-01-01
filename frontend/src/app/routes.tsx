import type { RouteObject } from "react-router";
import { MainLayout } from "../components/layout/MainLayout";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PageFallback } from "./PageFallback";
import { RouteError } from "./RouteError";

export const routes: RouteObject[] = [
  {
    element: <MainLayout />,
    children: [
      {
        // Error halaman dirender di dalam layout agar navigasi tetap dapat dipakai.
        errorElement: <RouteError />,
        // Muat pertama ke halaman lain: kerangka tampil sementara bagian halamannya diunduh.
        hydrateFallbackElement: <PageFallback />,
        children: [
          { index: true, element: <HomePage /> },
          {
            path: "builder",
            lazy: async () => ({
              Component: (await import("../pages/BuilderPage")).BuilderPage,
            }),
          },
          {
            path: "visualizer",
            lazy: async () => ({
              Component: (await import("../pages/VisualizerPage"))
                .VisualizerPage,
            }),
          },
          {
            path: "summary",
            lazy: async () => ({
              Component: (await import("../pages/SummaryPage")).SummaryPage,
            }),
          },
          {
            path: "catalog",
            lazy: async () => ({
              Component: (await import("../pages/CatalogPage")).CatalogPage,
            }),
          },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
