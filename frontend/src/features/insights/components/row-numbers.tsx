/** The numbers of a table row in words, on screens too narrow for its columns. */
export function RowNumbers({ numbers }: { numbers: [label: string, value: string | number][] }) {
  return (
    <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted-foreground sm:hidden">
      {numbers.map(([label, value]) => (
        <span key={label}>
          {label} <span className="font-semibold text-foreground">{value}</span>
        </span>
      ))}
    </span>
  );
}
