import type { ReactNode } from "react";
import { formatDate, formatIdr } from "../../lib/format";
import type { ComponentRecord } from "../../types/component";
import { ButtonLink } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { CATEGORY_VIEW, describeSpecs } from "./categories";
import { ProductImage } from "./ProductImage";
import { SourceLink } from "./SourceLink";
import { SyntheticBadge } from "./SyntheticBadge";

export function ProductDetails({
  item,
  version,
  onClose,
}: {
  /** `null` menutup dialog. */
  item: ComponentRecord | null;
  version: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={item !== null}
      onClose={onClose}
      title={item?.name ?? ""}
      actions={
        item && (
          <ButtonLink to={`/builder?category=${item.category}`}>
            Pilih {CATEGORY_VIEW[item.category].label} di Rakit PC
          </ButtonLink>
        )
      }
    >
      {item && <Details item={item} version={version} />}
    </Dialog>
  );
}

function Details({
  item,
  version,
}: {
  item: ComponentRecord;
  version: string;
}) {
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4">
        <div className="size-28 shrink-0">
          <ProductImage item={item} />
        </div>
        <div className="grid justify-items-start gap-2">
          <p className="text-metric tabular-nums">{formatIdr(item.priceIdr)}</p>
          {item.synthetic && <SyntheticBadge />}
        </div>
      </div>
      <dl>
        {describeSpecs(item.category, item.specs).map(({ label, value }) => (
          <Row key={label} label={label}>
            {value}
          </Row>
        ))}
        <Row label="Merek">{item.brand ?? "Tidak tersedia"}</Row>
        <Row label="SKU">{item.sku}</Row>
        <Row label="Versi katalog">{version}</Row>
        <Row label="Sumber">
          <SourceLink item={item} />
        </Row>
        <Row label="Diperiksa pada">
          {item.checkedAt ? formatDate(item.checkedAt) : "Tidak tersedia"}
        </Row>
      </dl>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-4 border-t border-border py-2 text-label">
      <dt className="font-normal text-text-secondary">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}
