/** Kunci kategori pada API; urutannya hanya untuk tampilan. */
export const CATEGORIES = [
  "CPU",
  "MB",
  "RAM",
  "GPU",
  "PSU",
  "STORAGE",
  "CASE",
  "COOLER",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** SKU yang dipilih eksplisit oleh pengguna; singleton hasil CP tidak masuk ke sini. */
export type Selections = Partial<Record<Category, string>>;

export interface CatalogVersion {
  version: string;
  label: string;
  createdAt: string;
  synthetic: boolean;
  componentCount: number;
}

export interface CatalogVersions {
  items: CatalogVersion[];
  defaultVersion: string | null;
}

export interface ComponentRecord {
  sku: string;
  category: Category;
  name: string;
  brand: string | null;
  priceIdr: number;
  specs: Record<string, unknown>;
  sourceUrl: string | null;
  checkedAt: string | null;
  imageUrl: string | null;
  synthetic: boolean;
}

export interface ComponentPage {
  version: string;
  items: ComponentRecord[];
  page: number;
  limit: number;
  total: number;
}
