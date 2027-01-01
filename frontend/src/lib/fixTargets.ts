import type { ApiError } from "../api/errors";
import { CATEGORIES, type Category } from "../types/component";
import type { RunView } from "../types/cp";

export interface FixTargets {
  budget: boolean;
  categories: Category[];
  /** Penyebabnya tidak menunjuk kategori tertentu. */
  allComponents: boolean;
}

const NONE: FixTargets = {
  budget: false,
  categories: [],
  allComponents: false,
};

/** Input yang disebut backend sebagai penyebab; hanya tujuan navigasi, bukan saran pengganti. */
export function fixTargets(
  run: RunView | null,
  error: ApiError | null,
): FixTargets {
  if (error) {
    if (error.kind === "FIXTURE_NOT_FOUND")
      return { budget: true, categories: [], allComponents: true };
    if (error.status !== 422 && error.kind !== "INVALID_REQUEST") return NONE;
    const fields = error.details.map(({ field }) => field);
    return {
      budget: fields.includes("budget_idr"),
      categories: CATEGORIES.filter((key) =>
        fields.includes(`selections.${key}`),
      ),
      allComponents: false,
    };
  }
  if (!run?.conflict) return NONE;
  const { ruleId, categories } = run.conflict;
  const selected = categories.filter((key) => run.input.selections[key]);
  // Scope seluruh kategori tanpa satu pun pilihan tidak menunjuk ke mana-mana.
  const specific = categories.length < CATEGORIES.length ? categories : [];
  return {
    budget: ruleId === "C13" || categories.length === 0,
    categories: selected.length > 0 ? selected : specific,
    allComponents: categories.length === 0,
  };
}
