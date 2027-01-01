import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps } from "react";
import { CONTROL } from "./control";

interface FormFieldProps extends Omit<
  ComponentProps<"input">,
  "id" | "className" | "prefix"
> {
  label: string;
  hint?: string;
  error?: string;
  /** Satuan di dalam input; sebutkan juga di label karena tidak dibaca screen reader. */
  prefix?: string;
}

/** Input berlabel; menerima langsung hasil `register()` dari React Hook Form. */
export function FormField({
  label,
  hint,
  error,
  prefix,
  ...props
}: FormFieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div>
      <label htmlFor={id} className="text-label">
        {label}
      </label>
      <div className="relative mt-1">
        {prefix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-text-muted"
          >
            {prefix}
          </span>
        )}
        <input
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`${CONTROL} ${prefix ? "pl-10" : ""}`}
        />
      </div>
      {hint && (
        <p
          id={`${id}-hint`}
          className="mt-1 text-label font-normal text-text-muted"
        >
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 flex items-start gap-1.5 text-label text-danger-text"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
