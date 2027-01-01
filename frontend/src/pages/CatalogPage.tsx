import { useState } from "react";
import { useSearchParams } from "react-router";
import { CatalogGate } from "../components/catalog/CatalogGate";
import { CATEGORY_VIEW, isCategory } from "../components/catalog/categories";
import { ProductCard } from "../components/catalog/ProductCard";
import { ProductDetails } from "../components/catalog/ProductDetails";
import { ProductResults } from "../components/catalog/ProductResults";
import { SyntheticBadge } from "../components/catalog/SyntheticBadge";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { SearchField } from "../components/ui/SearchField";
import { SelectField } from "../components/ui/SelectField";
import { formatDate } from "../lib/format";
import {
  CATEGORIES,
  type CatalogVersion,
  type ComponentRecord,
} from "../types/component";

export function CatalogPage() {
  return (
    <div className="grid gap-8">
      <PageHeader
        title="Katalog komponen"
        description="Spesifikasi dan harga komponen dari snapshot katalog, bukan harga pasar terkini."
        actions={<ButtonLink to="/builder">Ke Rakit PC</ButtonLink>}
      />
      <CatalogGate>{(catalog) => <Catalog catalog={catalog} />}</CatalogGate>
    </div>
  );
}

/** Alamat bisa diketik siapa saja; nilai yang tidak sah kembali ke bawaan. */
function readFilters(params: URLSearchParams) {
  const category = params.get("category");
  const page = Number(params.get("page"));
  return {
    category: isCategory(category) ? category : undefined,
    q: (params.get("q") ?? "").trim().slice(0, 200),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

function Catalog({ catalog }: { catalog: CatalogVersion }) {
  const [params, setParams] = useSearchParams();
  const [detail, setDetail] = useState<ComponentRecord | null>(null);
  const { category, q, page } = readFilters(params);

  const update = (
    changes: { category?: string; q?: string; page?: number },
    replace = false,
  ) => {
    // Filter baru selalu kembali ke halaman pertama.
    const next = { category: category ?? "", q, page: 1, ...changes };
    setParams(
      {
        ...(next.category && { category: next.category }),
        ...(next.q && { q: next.q }),
        ...(next.page > 1 && { page: String(next.page) }),
      },
      { replace, preventScrollReset: true },
    );
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-label text-text-secondary">
        <p>
          {catalog.label} · versi {catalog.version} ·{" "}
          {formatDate(catalog.createdAt)}
        </p>
        {catalog.synthetic && <SyntheticBadge />}
      </div>
      <Card>
        <search className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <SearchField
            label="Cari nama, merek, atau SKU"
            value={q}
            onSearch={(query) => update({ q: query }, true)}
          />
          <SelectField
            label="Kategori"
            value={category ?? ""}
            onChange={(event) => update({ category: event.target.value })}
          >
            <option value="">Semua kategori</option>
            {CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {CATEGORY_VIEW[key].label}
              </option>
            ))}
          </SelectField>
        </search>
      </Card>
      <ProductResults
        version={catalog.version}
        category={category}
        q={q}
        page={page}
        onPageChange={(next) => update({ page: next })}
        onClearFilters={() => update({ category: "", q: "" })}
      >
        {(item) => (
          <ProductCard
            item={item}
            action={
              <Button
                variant="secondary"
                aria-label={`Detail spesifikasi ${item.name}`}
                onClick={() => setDetail(item)}
              >
                Detail spesifikasi
              </Button>
            }
          />
        )}
      </ProductResults>
      <ProductDetails
        item={detail}
        version={catalog.version}
        onClose={() => setDetail(null)}
      />
    </div>
  );
}
