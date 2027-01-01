import { useId, type ComponentProps } from "react";
import { CONTROL } from "./control";

export function SelectField({
  label,
  ...props
}: Omit<ComponentProps<"select">, "id" | "className"> & { label: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-label">
        {label}
      </label>
      <select {...props} id={id} className={`${CONTROL} mt-1`} />
    </div>
  );
}
