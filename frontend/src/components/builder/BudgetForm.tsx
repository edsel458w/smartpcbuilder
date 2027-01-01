import { useForm } from "react-hook-form";
import { formatIdr, formatNumber, parseBudget } from "../../lib/format";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { CurrencyInput } from "./CurrencyInput";

/** Teks yang sedang diketik tetap lokal; hanya Terapkan/Enter yang mengirim nilai integer. */
export function BudgetForm({
  budgetIdr,
  onApply,
}: {
  budgetIdr: number | null;
  onApply: (budgetIdr: number) => void;
}) {
  const { register, handleSubmit, setValue, formState } = useForm({
    defaultValues: {
      budget: budgetIdr === null ? "" : formatNumber(budgetIdr),
    },
  });
  const submit = handleSubmit(({ budget }) => {
    const parsed = parseBudget(budget);
    if ("error" in parsed) return;
    setValue("budget", formatNumber(parsed.value));
    onApply(parsed.value);
  });
  return (
    <Card>
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
      >
        <CurrencyInput
          label="Anggaran maksimal (rupiah)"
          hint={
            budgetIdr === null
              ? "Untuk kedelapan komponen. Perhitungan dimulai setelah anggaran diterapkan."
              : `Yang berlaku saat ini: ${formatIdr(budgetIdr)}`
          }
          error={formState.errors.budget?.message}
          {...register("budget", {
            validate: (text) => {
              const parsed = parseBudget(text);
              return "error" in parsed ? parsed.error : true;
            },
          })}
        />
        {/* Sejajar dengan input, bukan dengan labelnya. */}
        <div className="grid sm:mt-7">
          <Button type="submit">Terapkan</Button>
        </div>
      </form>
    </Card>
  );
}
