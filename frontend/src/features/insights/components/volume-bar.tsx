/** Decoration for a table row that already holds the numbers. */
export function VolumeBar({
  value,
  overdue,
  most,
}: {
  value: number;
  overdue: number;
  most: number;
}) {
  const share = (part: number) => `${most ? (part / most) * 100 : 0}%`;
  return (
    <span className="mt-1.5 flex h-2 gap-0.5" aria-hidden="true">
      {overdue > 0 && (
        <span className="bg-chart-2 last:rounded-r" style={{ width: share(overdue) }} />
      )}
      {value > overdue && (
        <span className="rounded-r bg-chart-1" style={{ width: share(value - overdue) }} />
      )}
    </span>
  );
}
