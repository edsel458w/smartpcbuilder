import { RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useActiveRun, useCpRun, usePreviousRun } from "../../hooks/useCpRun";
import { useBuildStore } from "../../stores/buildStore";
import { CATEGORIES, type Category } from "../../types/component";
import type { RunView } from "../../types/cp";
import { isCategory } from "../catalog/categories";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { SectionHeader } from "../ui/SectionHeader";
import { BudgetForm } from "./BudgetForm";
import { ComponentPicker } from "./ComponentPicker";
import { ComponentSlot } from "./ComponentSlot";
import { RunDetails } from "./RunDetails";
import { RunPanel } from "./RunPanel";

/** Tanda pada slot yang disebut backend; scope seluruh kategori tidak menunjuk slot tertentu. */
function slotIssue(run: RunView | null, category: Category) {
  const categories = run?.conflict?.categories ?? [];
  if (categories.length === CATEGORIES.length || !categories.includes(category))
    return undefined;
  return run?.status === "DATA_INCOMPLETE"
    ? "Data tidak lengkap"
    : "Terlibat konflik";
}

export function Builder({ defaultVersion }: { defaultVersion: string }) {
  // Versi yang sudah dipakai dipertahankan walau versi bawaan berubah di tengah jalan.
  const version =
    useBuildStore((state) => state.catalogVersion) ?? defaultVersion;
  const budgetIdr = useBuildStore((state) => state.budgetIdr);
  const selections = useBuildStore((state) => state.selections);
  const { commit, retry } = useCpRun();
  const active = useActiveRun();
  const previous = usePreviousRun();
  const budgetRef = useRef<HTMLDivElement>(null);
  const componentsRef = useRef<HTMLElement>(null);

  const [params, setParams] = useSearchParams();
  const requested = params.get("category");
  const picking = isCategory(requested) ? requested : null;
  const setPicking = (category: Category | null) =>
    setParams(category ? { category } : {}, {
      replace: true,
      preventScrollReset: true,
    });

  const [confirmingReset, setConfirmingReset] = useState(false);
  const selectedCount = Object.keys(selections).length;

  const select = (category: Category, sku: string) => {
    commit({
      catalogVersion: version,
      selections: { ...selections, [category]: sku },
    });
    setPicking(null);
  };
  const remove = (category: Category) => {
    // Kunci dihapus, bukan diisi null (kontrak §8).
    const rest = Object.entries(selections).filter(([key]) => key !== category);
    commit({ catalogVersion: version, selections: Object.fromEntries(rest) });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <div ref={budgetRef}>
        <BudgetForm
          budgetIdr={budgetIdr}
          onApply={(value) =>
            commit({ catalogVersion: version, budgetIdr: value })
          }
        />
      </div>
      {/* Sebelum slot pada DOM agar di layar sempit hasilnya terlihat tanpa melewati delapan slot. */}
      <div className="lg:sticky lg:top-[calc(var(--header-height)+16px)] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:max-h-[calc(100dvh-var(--header-height)-32px)] lg:overflow-y-auto">
        <RunPanel
          active={active}
          previous={previous}
          budgetIdr={budgetIdr}
          onRetry={retry}
          onEditBudget={() =>
            budgetRef.current?.querySelector("input")?.focus()
          }
          onEditCategory={setPicking}
          onReviewComponents={() => componentsRef.current?.focus()}
        />
      </div>
      <section
        ref={componentsRef}
        tabIndex={-1}
        aria-label="Komponen"
        className="grid gap-5"
      >
        <SectionHeader
          title="Komponen"
          description={`${selectedCount} dari ${CATEGORIES.length} dipilih`}
          action={
            <Button
              variant="secondary"
              disabled={selectedCount === 0}
              onClick={() => setConfirmingReset(true)}
            >
              <RotateCcw aria-hidden />
              Reset pilihan
            </Button>
          }
        />
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {CATEGORIES.map((category) => (
            <li key={category} className="grid">
              <ComponentSlot
                category={category}
                version={version}
                sku={selections[category]}
                issue={slotIssue(active.run, category)}
                candidates={
                  // Domain belum dipropagasi bila pemeriksaan dihentikan.
                  active.status === "DATA_INCOMPLETE"
                    ? null
                    : (active.run?.domains?.[category] ?? null)
                }
                onPick={() => setPicking(category)}
                onRemove={() => remove(category)}
              />
            </li>
          ))}
        </ul>
      </section>
      <RunDetails status={active.status} run={active.run} previous={previous} />

      <ComponentPicker
        category={picking}
        version={version}
        active={active}
        selectedSku={picking ? selections[picking] : undefined}
        onSelect={(sku) => {
          if (picking) select(picking, sku);
        }}
        onClose={() => setPicking(null)}
      />
      <Dialog
        open={confirmingReset}
        onClose={() => setConfirmingReset(false)}
        title="Reset pilihan?"
        actions={
          <>
            <Button
              variant="secondary"
              data-autofocus
              onClick={() => setConfirmingReset(false)}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                commit({ catalogVersion: version, selections: {} });
                setConfirmingReset(false);
              }}
            >
              Hapus semua pilihan
            </Button>
          </>
        }
      >
        <p>
          {selectedCount} komponen akan dihapus dari rakitan. Anggaran tetap
          tersimpan.
        </p>
      </Dialog>
    </div>
  );
}
