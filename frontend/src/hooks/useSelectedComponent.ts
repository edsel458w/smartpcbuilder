import { useQuery } from "@tanstack/react-query";
import { queries } from "../api/queries";
import type { Category } from "../types/component";

/**
 * Nama dan harga untuk SKU terpilih. Kontrak belum punya GET per SKU, jadi dicari lewat `q`
 * lalu dicocokkan persis. `null` berarti SKU tidak ditemukan.
 */
export function useSelectedComponent(
  version: string,
  category: Category,
  sku: string | undefined,
) {
  return useQuery({
    ...queries.components({
      version,
      category,
      q: sku?.slice(0, 200),
      limit: 100,
    }),
    enabled: sku !== undefined,
    select: ({ items }) => items.find((item) => item.sku === sku) ?? null,
  });
}
