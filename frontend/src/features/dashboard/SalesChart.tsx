export function SalesChart({ values, format }: { values: number[]; format: (value: number) => string }) {
  const max = Math.max(...values);
  return (
    <ol className="flex h-56 items-end gap-2">
      {values.map((value, index) => (
        <li key={index} className="flex h-full flex-1 flex-col justify-end">
          <span className="sr-only text-center text-sm text-muted sm:not-sr-only">{format(value)}</span>
          <span className="rounded-md bg-primary" style={{ height: `${(value / max) * 100}%` }} />
        </li>
      ))}
    </ol>
  );
}
