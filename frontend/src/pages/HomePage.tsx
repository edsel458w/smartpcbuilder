import { ArrowRight, Puzzle, Wallet, Workflow } from "lucide-react";
import { Link } from "react-router";
import { CATEGORY_VIEW } from "../components/catalog/categories";
import { HeroIllustration } from "../components/home/HeroIllustration";
import { ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { SectionHeader } from "../components/ui/SectionHeader";
import { CATEGORIES } from "../types/component";

const CAPABILITIES = [
  {
    Icon: Puzzle,
    title: "Kompatibilitas komponen",
    text: "Socket, ukuran, daya, dan konektor diperiksa antarkomponen, bukan satu per satu.",
  },
  {
    Icon: Wallet,
    title: "Batas anggaran",
    text: "Anggaran ikut menjadi constraint, sehingga kandidat yang pasti melampauinya dikeluarkan.",
  },
  {
    Icon: Workflow,
    title: "Jejak constraint",
    text: "Setiap kandidat yang dikeluarkan tercatat bersama aturan penyebabnya.",
  },
];

const STEPS = [
  {
    title: "Tentukan budget",
    text: "Masukkan batas anggaran dalam rupiah sebagai constraint untuk seluruh komponen.",
  },
  {
    title: "Pilih komponen",
    text: "Mulai dari kategori mana saja. Kandidat yang tidak cocok dieliminasi beserta alasannya.",
  },
  {
    title: "Periksa constraint dan rencana",
    text: "Lihat jejak propagasi dan urutan parsial rencana perakitan.",
  },
];

export function HomePage() {
  return (
    <div className="grid gap-12">
      <title>Smart PC Builder</title>
      <section className="grid overflow-hidden rounded-hero border border-border bg-surface lg:grid-cols-12">
        <div className="self-center px-5 py-10 sm:px-10 lg:col-span-7 lg:px-14 lg:py-16">
          <h1 tabIndex={-1} className="max-w-[20ch] text-display text-balance">
            Rakit PC yang sesuai kebutuhanmu
          </h1>
          <p className="mt-4 max-w-[42ch] text-text-secondary">
            Pilih komponen, atur anggaran, dan periksa kompatibilitas dengan
            Constraint Posting.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/builder">Mulai merakit PC</ButtonLink>
            <ButtonLink to="/catalog" variant="secondary">
              Lihat katalog
            </ButtonLink>
          </div>
        </div>
        <div className="grid place-items-center bg-surface-strong p-6 sm:p-8 lg:col-span-5">
          <HeroIllustration />
        </div>
      </section>

      <section aria-labelledby="kemampuan">
        <h2 id="kemampuan" className="sr-only">
          Kemampuan Smart PC Builder
        </h2>
        <ul className="grid gap-8 sm:grid-cols-3 sm:gap-6 lg:gap-10">
          {CAPABILITIES.map(({ Icon, title, text }) => (
            <li key={title} className="flex gap-4 sm:flex-col lg:flex-row">
              <span className="grid size-11 shrink-0 place-items-center rounded-input bg-primary text-on-primary">
                <Icon aria-hidden className="size-6" />
              </span>
              <div>
                <h3 className="text-h3">{title}</h3>
                <p className="mt-1 text-text-secondary">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-5">
        <SectionHeader
          title="Pilih kategori komponen"
          description="Buka katalog untuk melihat spesifikasi dan harga tiap kategori."
        />
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {CATEGORIES.map((category) => {
            const { label, summary, Icon } = CATEGORY_VIEW[category];
            return (
              <li key={category} className="grid">
                <Link
                  to={`/catalog?category=${category}`}
                  className="flex flex-col rounded-card border border-border bg-surface p-4 transition-colors duration-150 hover:border-link sm:p-5"
                >
                  <Icon
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-9 text-link"
                  />
                  <h3 className="mt-4 text-h3">{label}</h3>
                  <p className="mt-1 text-label font-normal text-text-secondary">
                    {summary}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-label text-link">
                    Lihat katalog
                    <ArrowRight aria-hidden className="size-4" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="grid gap-5">
        <SectionHeader title="Cara kerja" />
        <ol className="grid gap-4 sm:grid-cols-3 sm:gap-6">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="grid">
              <Card>
                <h3 className="text-h3">
                  {index + 1}. {title}
                </h3>
                <p className="mt-2 text-text-secondary">{text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
