import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Proxy /api/v1 belum diatur: origin backend masih menunggu keputusan tim.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    projects: [
      {
        // fetch dan AbortSignal asli Node; milik jsdom tidak saling kompatibel.
        extends: true,
        test: {
          name: "data",
          environment: "node",
          include: ["tests/{unit,integration}/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          // getByRole menelusuri seluruh DOM Builder; alur terpanjang butuh ±5 detik di jsdom.
          testTimeout: 20_000,
          include: ["tests/components/**/*.test.tsx"],
          setupFiles: ["tests/components/setup.ts"],
        },
      },
    ],
  },
});
