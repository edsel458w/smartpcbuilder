import { Builder } from "../components/builder/Builder";
import { CatalogGate } from "../components/catalog/CatalogGate";
import { ButtonLink } from "../components/ui/Button";
import { PageHeader } from "../components/ui/PageHeader";

export function BuilderPage() {
  return (
    <div className="grid gap-8">
      <PageHeader
        title="Rakit PC"
        description="Atur anggaran dan pilih komponen dari delapan kategori dalam urutan apa pun."
        actions={
          <ButtonLink to="/catalog" variant="secondary">
            Lihat katalog
          </ButtonLink>
        }
      />
      <CatalogGate>
        {({ version }) => <Builder defaultVersion={version} />}
      </CatalogGate>
    </div>
  );
}
