import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:4173";
const fixtureURL = "http://localhost:4174";
const fixtureDir = "node_modules/.tmp/e2e-fixture";

// Menguji dua bundle produksi: mode HTTP dari `npm run build` (jalankan lebih dulu) dan mode
// fixture yang dibangun di sini, terpisah dari dist. `--mode fixture` membedakan kedua preview; Vite
// menolak dua proses preview dengan mode yang sama.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL },
  projects: [
    { name: "desktop-1280", use: { viewport: { width: 1280, height: 800 } } },
    { name: "mobile-390", use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: [
    { command: "npm run preview -- --strictPort", url: baseURL },
    {
      command: `npx vite build --outDir ${fixtureDir} --emptyOutDir && npm run preview -- --mode fixture --outDir ${fixtureDir} --port 4174 --strictPort`,
      url: fixtureURL,
      env: { VITE_API_MODE: "fixture" },
    },
  ],
});
