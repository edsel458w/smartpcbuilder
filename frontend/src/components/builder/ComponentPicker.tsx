import { Check } from "lucide-react";
import { useId, useState } from "react";
import type { ActiveRun } from "../../hooks/useCpRun";
import { useEliminations } from "../../hooks/useEliminations";
import { candidateState } from "../../lib/candidates";
import type { Category } from "../../types/component";
import type { DisplayStatus } from "../../types/cp";
import { CATEGORY_VIEW } from "../catalog/categories";
import { ProductCard } from "../catalog/ProductCard";
import { ProductResults } from "../catalog/ProductResults";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { SearchField } from "../ui/SearchField";
import { CandidateStatus, EliminationsError } from "./CandidateStatus";

const STATUS_NOTE: Partial<Record<DisplayStatus, string>> = {
  IDLE: "Status kandidat tersedia setelah anggaran diterapkan.",
  PENDING: "Status kandidat sedang dihitung.",
  ERROR: "Status kandidat tidak tersedia karena pemeriksaan terakhir gagal.",
};

interface PickerProps {
  version: string;
  /** Hasil untuk input saat ini; hasil lama tidak pernah dipakai di sini. */
  active: ActiveRun;
  selectedSku: string | undefined;
  onSelect: (sku: string) => void;
}

export function ComponentPicker({
  category,
  onClose,
  ...props
}: PickerProps & {
  /** `null` menutup dialog. */
  category: Category | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      variant="wide"
      open={category !== null}
      onClose={onClose}
      title={category ? `Pilih ${CATEGORY_VIEW[category].label}` : ""}
    >
      {category && <Options key={category} category={category} {...props} />}
    </Dialog>
  );
}

function Options({
  category,
  version,
  active: { status, run },
  selectedSku,
  onSelect,
}: PickerProps & { category: Category }) {
  const [{ q, page }, setFilter] = useState({ q: "", page: 1 });
  const eliminations = useEliminations(run);
  const id = useId();
  return (
    <div className="grid gap-5">
      <p className="max-w-prose text-text-secondary">
        Daftar ini memuat seluruh katalog pada kategori ini. Kecocokan diperiksa
        setelah komponen dipilih.{" "}
        {run
          ? "Status pada setiap kartu berasal dari pemeriksaan pilihan saat ini."
          : STATUS_NOTE[status]}
      </p>
      <EliminationsError {...eliminations} />
      <SearchField
        label="Cari nama, merek, atau SKU"
        value={q}
        onSearch={(query) => setFilter({ q: query, page: 1 })}
      />
      <ProductResults
        version={version}
        category={category}
        q={q}
        page={page}
        onPageChange={(next) => setFilter({ q, page: next })}
        onClearFilters={() => setFilter({ q: "", page: 1 })}
      >
        {(item) => {
          const selected = item.sku === selectedSku;
          const eliminated =
            run !== null &&
            candidateState(run, category, item.sku) === "ELIMINATED";
          const noteId = `${id}-${item.sku}`;
          return (
            <ProductCard
              item={item}
              selected={selected}
              note={
                run && (
                  <div id={noteId}>
                    <CandidateStatus
                      run={run}
                      category={category}
                      sku={item.sku}
                      eliminations={eliminations}
                    />
                    {eliminated && !selected && (
                      <p className="mt-1 text-label font-normal text-danger-text">
                        Jika tetap dipilih, pemeriksaan berikutnya dapat
                        berakhir dengan konflik.
                      </p>
                    )}
                  </div>
                )
              }
              action={
                <Button
                  variant={eliminated ? "secondary" : "primary"}
                  disabled={selected}
                  aria-describedby={run ? noteId : undefined}
                  aria-label={`${selected ? "Dipilih:" : "Pilih"} ${item.name}`}
                  onClick={() => onSelect(item.sku)}
                >
                  {selected && <Check aria-hidden />}
                  {selected ? "Dipilih" : "Pilih"}
                </Button>
              }
            />
          );
        }}
      </ProductResults>
    </div>
  );
}
