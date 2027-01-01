import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { Link, type LinkProps } from "react-router";

const VARIANTS = {
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed",
  secondary:
    "border border-control-border bg-surface text-text hover:bg-surface-muted",
  ghost: "text-link hover:bg-info-bg",
  destructive: "bg-danger-text text-surface hover:bg-surface-strong",
};

type Variant = keyof typeof VARIANTS;

const BASE =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-input px-4 py-2 text-label font-semibold transition-colors duration-150 [&_svg]:size-5 [&_svg]:shrink-0";

interface ButtonProps extends Omit<ComponentProps<"button">, "className"> {
  variant?: Variant;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  loading = false,
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <button
      {...props}
      type={type}
      disabled={inactive}
      aria-busy={loading || undefined}
      className={`${BASE} ${inactive ? "cursor-not-allowed border border-border bg-surface-muted text-text-muted" : VARIANTS[variant]}`}
    >
      {loading && <LoaderCircle aria-hidden className="animate-spin" />}
      {children}
    </button>
  );
}

/** Navigasi yang tampil seperti tombol; tetap berupa tautan asli. */
export function ButtonLink({
  variant = "primary",
  ...props
}: Omit<LinkProps, "className"> & { variant?: Variant }) {
  return <Link {...props} className={`${BASE} ${VARIANTS[variant]}`} />;
}
