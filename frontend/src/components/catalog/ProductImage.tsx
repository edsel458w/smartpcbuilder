import { useState } from "react";
import type { ComponentRecord } from "../../types/component";
import { CATEGORY_VIEW } from "./categories";

/** Foto SKU bila ada; jika tidak, ikon kategori berlabel agar tidak dikira foto produk. */
export function ProductImage({
  item,
  compact = false,
}: {
  item: Pick<ComponentRecord, "category" | "name" | "imageUrl">;
  /** Ukuran kecil: keterangan placeholder hanya untuk pembaca layar. */
  compact?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { Icon } = CATEGORY_VIEW[item.category];
  const showPhoto = item.imageUrl !== null && item.imageUrl !== failedUrl;
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 rounded-input bg-surface-muted p-2 text-center text-text-muted">
      {showPhoto ? (
        <img
          src={item.imageUrl ?? undefined}
          alt={`Foto ${item.name}`}
          loading="lazy"
          onError={() => setFailedUrl(item.imageUrl)}
          className="size-full object-contain"
        />
      ) : (
        <>
          <Icon
            aria-hidden
            strokeWidth={1.25}
            className={compact ? "size-7" : "size-10"}
          />
          <span className={compact ? "sr-only" : "text-caption"}>
            Gambar belum tersedia
          </span>
        </>
      )}
    </div>
  );
}
