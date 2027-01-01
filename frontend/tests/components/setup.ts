import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// Halaman dimuat lazy; impor pertama bisa melewati batas bawaan 1 detik saat CPU sibuk.
configure({ asyncUtilTimeout: 5000 });
afterEach(cleanup);
