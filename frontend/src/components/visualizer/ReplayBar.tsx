import {
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { useId } from "react";
import { SPEEDS, type ReplayControl } from "../../hooks/useReplay";
import type { TraceEvent } from "../../types/cp";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { SelectField } from "../ui/SelectField";
import { domainChange, eventLabel } from "./eventView";

const speedLabel = (speed: number) => `${String(speed).replace(".", ",")}×`;

export function ReplayBar({
  replay,
  event,
  remaining,
}: {
  replay: ReplayControl;
  event: TraceEvent;
  /** Jumlah kandidat seluruh kategori pada posisi ini. */
  remaining: number | null;
}) {
  const id = useId();
  const { index, last, playing, speed } = replay;
  return (
    <Card>
      <section aria-label="Replay" className="grid gap-4">
        <div className="flex flex-wrap items-end gap-2">
          <Button
            variant="secondary"
            disabled={index === 0}
            onClick={() => replay.seek(0)}
          >
            <RotateCcw aria-hidden />
            Reset
          </Button>
          <Button
            variant="secondary"
            disabled={index === 0}
            onClick={() => replay.seek(index - 1)}
          >
            <ChevronLeft aria-hidden />
            Sebelumnya
          </Button>
          <Button onClick={playing ? replay.pause : replay.play}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {playing ? "Jeda" : "Putar"}
          </Button>
          <Button
            variant="secondary"
            disabled={index === last}
            onClick={() => replay.seek(index + 1)}
          >
            Berikutnya
            <ChevronRight aria-hidden />
          </Button>
          <Button
            variant="secondary"
            disabled={index === last}
            onClick={() => replay.seek(last)}
          >
            Kondisi akhir
            <ChevronsRight aria-hidden />
          </Button>
          <div className="w-28 sm:ml-auto">
            <SelectField
              label="Kecepatan"
              value={speed}
              onChange={({ target }) => replay.setSpeed(Number(target.value))}
            >
              {SPEEDS.map((value) => (
                <option key={value} value={value}>
                  {speedLabel(value)}
                </option>
              ))}
            </SelectField>
          </div>
        </div>
        <div>
          <label
            htmlFor={id}
            className="flex flex-wrap justify-between gap-x-4 text-label tabular-nums"
          >
            <span>
              Event {index + 1} dari {last + 1}
            </span>
            <span>{remaining ?? "N/A"} kandidat tersisa</span>
          </label>
          <input
            id={id}
            type="range"
            min={1}
            max={last + 1}
            value={index + 1}
            aria-valuetext={`Event ${index + 1} dari ${last + 1}, ${eventLabel(event.eventType)}`}
            onChange={({ target }) => replay.seek(Number(target.value) - 1)}
            className="mt-1 h-11 w-full accent-link"
          />
        </div>
        {/* Saat diputar, pengumuman tiap event akan saling memotong. */}
        <p
          aria-live={playing ? "off" : "polite"}
          className="min-h-10 text-label font-normal wrap-anywhere"
        >
          <b>{eventLabel(event.eventType)}</b>
          {event.ruleId && ` · ${event.ruleId}`}
          {domainChange(event) && ` · ${domainChange(event)}`}
          {" · "}
          {event.reason}
        </p>
      </section>
    </Card>
  );
}
