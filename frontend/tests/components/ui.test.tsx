import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Button } from "../../src/components/ui/Button";
import { Dialog } from "../../src/components/ui/Dialog";
import { FormField } from "../../src/components/ui/FormField";
import { MetricCard } from "../../src/components/ui/MetricCard";
import { StatusBanner } from "../../src/components/ui/StatusBanner";
import { STATUS_VIEW } from "../../src/components/ui/status";

test("hanya COMPLETE yang disebut tervalidasi dan setiap label status unik", () => {
  const labels = Object.values(STATUS_VIEW).map(({ label }) => label);
  expect(labels.filter((label) => /tervalidasi/i.test(label))).toEqual([
    STATUS_VIEW.COMPLETE.label,
  ]);
  expect(new Set(labels).size).toBe(labels.length);
});

test("konflik diumumkan mendesak, hasil parsial tidak", () => {
  render(
    <>
      <StatusBanner status="CONFLICT">C13</StatusBanner>
      <StatusBanner status="PARTIAL" />
    </>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Konflik constraintC13");
  expect(screen.getByRole("status")).toHaveTextContent(
    "Perlu pilihan lanjutan",
  );
});

test("FormField menghubungkan label, hint, dan error ke input", () => {
  render(
    <FormField label="Anggaran" hint="Dalam rupiah" error="Wajib diisi" />,
  );
  const input = screen.getByLabelText("Anggaran");
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Dalam rupiah Wajib diisi");
});

test("Button yang sedang memuat tidak dapat ditekan", () => {
  render(<Button loading>Terapkan</Button>);
  const button = screen.getByRole("button", { name: "Terapkan" });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute("aria-busy", "true");
});

test("MetricCard membedakan data kosong dari nol", () => {
  render(
    <>
      <MetricCard label="Reduksi CP" value={null} unit="%" />
      <MetricCard label="Iterasi" value={0} />
    </>,
  );
  expect(screen.getByText("N/A")).toBeInTheDocument();
  expect(screen.queryByText("%")).not.toBeInTheDocument();
  expect(screen.getByText("0")).toBeInTheDocument();
});

test("Dialog destruktif memulai fokus di tombol batal, bukan tombol tutup", () => {
  // jsdom belum mengimplementasikan showModal.
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  render(
    <Dialog
      open
      onClose={vi.fn()}
      title="Reset?"
      actions={<Button data-autofocus>Batal</Button>}
    >
      Pilihan akan dihapus.
    </Dialog>,
  );
  expect(screen.getByRole("button", { name: "Batal" })).toHaveFocus();
});
