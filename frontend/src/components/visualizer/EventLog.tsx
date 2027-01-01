import { useState } from "react";
import type { TraceEvent } from "../../types/cp";
import { SelectField } from "../ui/SelectField";
import { eventLabel } from "./eventView";
import { Cell, RowButton, ScrollTable } from "./ScrollTable";

const unique = (values: string[]) => [...new Set(values)].sort();

/**
 * Event mentah sesuai urutan terima, termasuk saat log tidak bisa diputar. Filter hanya
 * menyembunyikan baris; replay tetap menerapkan seluruh event.
 * shortcut: semua baris dirender, pakai daftar virtual bila log mencapai ribuan event.
 */
export function EventLog({
  events,
  currentSeq,
  onSeek,
}: {
  events: TraceEvent[];
  currentSeq: number | null;
  /** Tidak ada bila replay dihentikan. */
  onSeek?: (index: number) => void;
}) {
  const [type, setType] = useState("");
  const [rule, setRule] = useState("");
  const rows = events.filter(
    (event) =>
      (type === "" || event.eventType === type) &&
      (rule === "" || event.ruleId === rule),
  );
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:max-w-lg sm:grid-cols-2">
        <SelectField
          label="Jenis event"
          value={type}
          onChange={({ target }) => setType(target.value)}
        >
          <option value="">Semua jenis</option>
          {unique(events.map(({ eventType }) => eventType)).map((value) => (
            <option key={value}>{value}</option>
          ))}
        </SelectField>
        <SelectField
          label="Constraint"
          value={rule}
          onChange={({ target }) => setRule(target.value)}
        >
          <option value="">Semua constraint</option>
          {unique(events.flatMap(({ ruleId }) => ruleId ?? [])).map((value) => (
            <option key={value}>{value}</option>
          ))}
        </SelectField>
      </div>
      <p role="status" className="text-label font-normal text-text-secondary">
        {rows.length} dari {events.length} event ditampilkan
      </p>
      <ScrollTable
        tall
        caption="Log event"
        head={[
          "Event",
          "Jenis",
          "Pass",
          "Constraint",
          "Variabel",
          "Sebelum → sesudah",
          "SKU dihapus",
          "Alasan",
        ]}
      >
        {rows.map((event, index) => {
          const current = event.seq === currentSeq;
          return (
            // seq bisa berulang pada log yang rusak.
            <tr
              key={`${event.seq}-${index}`}
              aria-current={current ? "step" : undefined}
              className={current ? "bg-info-bg" : undefined}
            >
              <Cell>
                {onSeek ? (
                  <RowButton
                    label={`Tampilkan event ${event.seq}`}
                    onClick={() => onSeek(event.seq - 1)}
                  >
                    {event.seq}
                  </RowButton>
                ) : (
                  event.seq
                )}
              </Cell>
              <Cell>
                <span className="whitespace-nowrap">
                  {eventLabel(event.eventType)}
                </span>
                <br />
                <span className="font-mono text-caption">
                  {event.eventType}
                </span>
              </Cell>
              <Cell>{event.passNo ?? "-"}</Cell>
              <Cell>{event.ruleId ?? "-"}</Cell>
              <Cell>{event.variable ?? "-"}</Cell>
              <Cell>
                {event.beforeCount === null && event.afterCount === null
                  ? "-"
                  : `${event.beforeCount ?? "N/A"} → ${event.afterCount ?? "N/A"}`}
              </Cell>
              <Cell>{event.removedSkus.join(", ") || "-"}</Cell>
              <Cell>
                <span className="block min-w-60">{event.reason}</span>
              </Cell>
            </tr>
          );
        })}
      </ScrollTable>
    </div>
  );
}
