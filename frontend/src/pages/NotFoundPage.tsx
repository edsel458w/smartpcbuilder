import { MapPinOff } from "lucide-react";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";

export function NotFoundPage() {
  return (
    <div className="grid gap-8">
      <PageHeader
        title="Halaman tidak ditemukan"
        description="Alamat yang dibuka tidak ada di Smart PC Builder."
      />
      <EmptyState
        Icon={MapPinOff}
        title="Kembali ke halaman yang tersedia"
        message="Periksa alamatnya, atau mulai lagi dari Beranda."
        action={<ButtonLink to="/">Ke Beranda</ButtonLink>}
      />
    </div>
  );
}
