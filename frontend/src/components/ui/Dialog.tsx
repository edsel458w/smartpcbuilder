import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./Button";

const VARIANTS = {
  dialog:
    "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg rounded-card",
  wide: "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl rounded-card",
  drawer: "ml-auto h-dvh max-h-none w-80 max-w-[calc(100%-3rem)]",
};

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  variant?: keyof typeof VARIANTS;
  children: ReactNode;
  /** Tombol aksi; pada aksi destruktif beri `data-autofocus` ke tombol batal. */
  actions?: ReactNode;
}

/** `<dialog>` native: fokus terkunci, Escape, dan pengembalian fokus ditangani browser. */
export function Dialog({
  open,
  onClose,
  title,
  variant = "dialog",
  children,
  actions,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!open) {
      dialog?.close();
      return;
    }
    dialog?.showModal();
    // React tidak menulis atribut `autofocus`, jadi fokus awal dialog diatur di sini.
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => {
        if (open) onClose();
        // Pemicunya bisa sudah hilang atau nonaktif (reset, tautan dari halaman lain); saat itu
        // fokus jatuh ke body atau masih tercatat di dalam dialog yang sudah tertutup.
        const active = document.activeElement;
        if (active === document.body || ref.current?.contains(active))
          document.querySelector<HTMLElement>("main h1")?.focus();
      }}
      // Klik di luar hanya menutup drawer; dialog konfirmasi perlu keputusan eksplisit.
      {...(variant === "drawer" && { closedby: "any" })}
      className={`scroll-py-20 overflow-y-auto bg-surface text-text shadow-popover ${VARIANTS[variant]}`}
    >
      {/* Judul, Tutup, dan tombol aksi tetap terlihat saat isi dialog digulir. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface px-4 pt-4 pb-2 sm:px-5">
        <h1 id={titleId} className="text-h3">
          {title}
        </h1>
        <Button variant="ghost" aria-label="Tutup" onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>
      <div className="px-4 pt-2 pb-4 sm:px-5 sm:pb-5">{children}</div>
      {actions && (
        <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-3 border-t border-border bg-surface px-4 py-3 sm:px-5">
          {actions}
        </div>
      )}
    </dialog>
  );
}
