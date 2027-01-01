import { Card } from "./Card";

/** `null` berarti belum tersedia dan tampil sebagai N/A, bukan nol. */
export function MetricCard({
  label,
  value,
  unit,
  description,
}: {
  label: string;
  value: number | string | null;
  unit?: string;
  description?: string;
}) {
  return (
    <Card>
      <p className="text-label text-text-secondary">{label}</p>
      <p className="mt-1 text-metric tabular-nums">
        {value ?? "N/A"}
        {value !== null && unit && (
          <span className="ml-1 text-label">{unit}</span>
        )}
      </p>
      {description && (
        <p className="mt-1 text-caption text-text-muted">{description}</p>
      )}
    </Card>
  );
}
