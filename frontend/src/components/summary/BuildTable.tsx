import { CircleCheck } from "lucide-react";
import { useSelectedComponent } from "../../hooks/useSelectedComponent";
import { formatDate, formatIdr, formatNumber } from "../../lib/format";
import { finalFrame } from "../../lib/trace";
import { CATEGORIES, type Category } from "../../types/component";
import type { RunView } from "../../types/cp";
import { CATEGORY_VIEW, describeSpecs } from "../catalog/categories";
import { ProductImage } from "../catalog/ProductImage";
import { SourceLink } from "../catalog/SourceLink";
import { Skeleton } from "../ui/Skeleton";
import { Tag } from "../ui/Tag";
import { Cell, RowButton, ScrollTable } from "../visualizer/ScrollTable";
import { VARIABLE_VIEW, variableState } from "../visualizer/variableState";

const ORIGIN_VIEW = {
  ...VARIABLE_VIEW,
  INFERRED: { ...VARIABLE_VIEW.INFERRED, label: "Hasil CP", Icon: CircleCheck },
};

/** Delapan kategori menurut input dan domain run; nama dan harga dari versi katalog run itu. */
export function BuildTable({ run }: { run: RunView }) {
  return (
    <ScrollTable
      caption="Komponen per kategori"
      head={["Komponen", "Harga", "Asal", "Spesifikasi", "Sumber"]}
    >
      {CATEGORIES.map((category) => (
        <BuildRow key={category} run={run} category={category} />
      ))}
    </ScrollTable>
  );
}

function BuildRow({ run, category }: { run: RunView; category: Category }) {
  const state = variableState(run, finalFrame(run), category);
  const chosen = run.input.selections[category];
  const domain = run.domains?.[category];
  const sku = chosen ?? (state === "INFERRED" ? domain?.[0] : undefined);
  const { data, error, isLoading, refetch } = useSelectedComponent(
    run.input.version,
    category,
    sku,
  );
  const { label } = CATEGORY_VIEW[category];
  const views = [
    ...(chosen && state !== "SELECTED" ? [ORIGIN_VIEW.SELECTED] : []),
    ORIGIN_VIEW[state],
  ];
  const unavailable = sku ? "Tidak tersedia" : "-";
  return (
    <tr>
      <Cell>
        <div className="flex w-44 gap-3 sm:w-56 lg:w-72">
          <div className="size-14 shrink-0">
            <ProductImage
              compact
              item={data ?? { category, name: label, imageUrl: null }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-text-secondary">{label}</p>
            {sku ? (
              <>
                {isLoading && <Skeleton className="my-1 h-5 w-28" />}
                {data && (
                  <p className="font-semibold wrap-anywhere">{data.name}</p>
                )}
                <p className="font-mono text-code wrap-anywhere">{sku}</p>
                {error && (
                  <p className="mt-1">
                    Detail gagal dimuat.{" "}
                    <RowButton
                      label={`Coba lagi ${label}`}
                      onClick={() => void refetch()}
                    >
                      Coba lagi
                    </RowButton>
                  </p>
                )}
              </>
            ) : (
              <p className="font-semibold">Belum final</p>
            )}
          </div>
        </div>
      </Cell>
      <Cell>
        <span className="whitespace-nowrap tabular-nums">
          {data ? formatIdr(data.priceIdr) : sku && !isLoading ? "N/A" : "-"}
        </span>
      </Cell>
      <Cell>
        <div className="grid justify-items-start gap-1 whitespace-nowrap">
          {views.map(({ label: origin, tone, Icon }) => (
            <Tag key={origin} tone={tone} Icon={Icon}>
              {origin}
            </Tag>
          ))}
          {!sku && domain && state !== "UNCHECKED" && (
            <p className="tabular-nums">
              {`${formatNumber(domain.length)} kandidat`}
            </p>
          )}
        </div>
      </Cell>
      <Cell>
        {data ? (
          <ul className="min-w-44">
            {describeSpecs(category, data.specs)
              .filter(({ detailOnly }) => !detailOnly)
              .slice(0, 3)
              .map(({ label: spec, value }) => (
                <li key={spec}>
                  <span className="text-text-secondary">{spec}</span> {value}
                </li>
              ))}
          </ul>
        ) : (
          unavailable
        )}
      </Cell>
      <Cell>
        {data ? (
          <div className="min-w-32">
            <SourceLink item={data} />
            {data.checkedAt && <p>Diperiksa {formatDate(data.checkedAt)}</p>}
          </div>
        ) : (
          unavailable
        )}
      </Cell>
    </tr>
  );
}
