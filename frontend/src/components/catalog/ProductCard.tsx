import type { ReactNode } from "react";
import { formatIdr } from "../../lib/format";
import type { ComponentRecord } from "../../types/component";
import { Card } from "../ui/Card";
import { CATEGORY_VIEW, describeSpecs } from "./categories";
import { ProductImage } from "./ProductImage";

/** Data katalog saja; kartu ini tidak menyatakan kompatibilitas. */
export function ProductCard({
  item,
  selected = false,
  note,
  action,
}: {
  item: ComponentRecord;
  selected?: boolean;
  /** Keterangan dari pemanggil, misalnya status kandidat. */
  note?: ReactNode;
  action: ReactNode;
}) {
  return (
    <Card variant={selected ? "selected" : "default"}>
      <div className="flex h-full gap-4 sm:flex-col">
        <div className="aspect-square w-24 shrink-0 self-start sm:aspect-4/3 sm:w-full">
          <ProductImage item={item} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-label text-text-muted">
            {CATEGORY_VIEW[item.category].label}
          </p>
          <h3 className="text-h3 wrap-anywhere">{item.name}</h3>
          <p className="font-mono text-code wrap-anywhere text-text-muted">
            {item.sku}
          </p>
          <dl className="mt-3 grid gap-1 text-label font-normal">
            {describeSpecs(item.category, item.specs)
              .filter(({ detailOnly }) => !detailOnly)
              .slice(0, 3)
              .map(({ label, value }) => (
                <div key={label} className="flex flex-wrap gap-x-1.5">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="wrap-anywhere">{value}</dd>
                </div>
              ))}
          </dl>
          {note && <div className="mt-3">{note}</div>}
          <div className="mt-auto pt-4">
            <p className="text-h3 tabular-nums">{formatIdr(item.priceIdr)}</p>
            <div className="mt-3 grid">{action}</div>
          </div>
        </div>
      </div>
    </Card>
  );
}
