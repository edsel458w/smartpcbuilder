import type { ComponentProps } from "react";
import { formatNumber, parseBudget } from "../../lib/format";
import { FormField } from "../ui/FormField";

/** Input rupiah; nilai sah dirapikan menjadi "10.000.000" saat ditinggalkan. */
export function CurrencyInput({
  onBlur,
  ...props
}: Omit<
  ComponentProps<typeof FormField>,
  "type" | "inputMode" | "prefix" | "placeholder"
>) {
  return (
    <FormField
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      prefix="Rp"
      placeholder="Contoh: 10.000.000"
      onBlur={(event) => {
        const parsed = parseBudget(event.target.value);
        if ("value" in parsed) event.target.value = formatNumber(parsed.value);
        onBlur?.(event);
      }}
    />
  );
}
