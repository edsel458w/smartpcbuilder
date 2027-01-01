import { CircleAlert, Trash2 } from "lucide-react";
import { useRef } from "react";
import { useSelectedComponent } from "../../hooks/useSelectedComponent";
import { formatIdr, formatNumber } from "../../lib/format";
import type { Category } from "../../types/component";
import { CATEGORY_VIEW } from "../catalog/categories";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Skeleton } from "../ui/Skeleton";
import { Tag } from "../ui/Tag";

export function ComponentSlot({
  category,
  version,
  sku,
  issue,
  candidates,
  onPick,
  onRemove,
}: {
  category: Category;
  version: string;
  /** Pilihan eksplisit pengguna. */
  sku: string | undefined;
  /** Masalah yang menyebut kategori ini pada run saat ini. */
  issue: string | undefined;
  /** Domain dari run untuk input saat ini; `null` bila belum ada hasil. */
  candidates: string[] | null;
  onPick: () => void;
  onRemove: () => void;
}) {
  const pickRef = useRef<HTMLButtonElement>(null);
  const { label, Icon } = CATEGORY_VIEW[category];
  return (
    <Card variant={sku ? "selected" : "default"}>
      <div className="flex h-full flex-col gap-4">
        <div>
          <Icon
            aria-hidden
            strokeWidth={1.5}
            className="size-8 text-text-secondary"
          />
          <div className="mt-3">
            <h3 className="text-label text-text-secondary">{label}</h3>
            {sku ? (
              <Selection version={version} category={category} sku={sku} />
            ) : (
              <p className="text-text-muted">Belum dipilih</p>
            )}
            {candidates && (!sku || candidates.length === 0) && (
              <p className="mt-1 text-label text-text-secondary tabular-nums">
                {candidates.length === 1
                  ? `Satu kandidat tersisa: ${candidates[0]}`
                  : `${formatNumber(candidates.length)} kandidat tersisa`}
              </p>
            )}
            {issue && (
              <div className="mt-2">
                <Tag tone="danger" Icon={CircleAlert}>
                  {issue}
                </Tag>
              </div>
            )}
          </div>
        </div>
        <div className="mt-auto flex gap-1">
          <div className="grid flex-1">
            <Button
              ref={pickRef}
              variant="secondary"
              aria-label={`${sku ? "Ganti" : "Pilih"} ${label}`}
              onClick={onPick}
            >
              {sku ? "Ganti" : "Pilih"}
            </Button>
          </div>
          {sku && (
            <Button
              variant="ghost"
              aria-label={`Hapus ${label}`}
              title={`Hapus ${label}`}
              onClick={() => {
                onRemove();
                // Tombol ini ikut hilang bersama pilihannya.
                pickRef.current?.focus();
              }}
            >
              <Trash2 aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function Selection({
  version,
  category,
  sku,
}: {
  version: string;
  category: Category;
  sku: string;
}) {
  const { data, isPending } = useSelectedComponent(version, category, sku);
  return (
    <>
      <p className="font-semibold wrap-anywhere">{data?.name ?? sku}</p>
      {isPending ? (
        <Skeleton className="mt-1 h-5 w-28" />
      ) : (
        <p className="tabular-nums">
          {data ? formatIdr(data.priceIdr) : "Harga tidak tersedia"}
        </p>
      )}
    </>
  );
}
