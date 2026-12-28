interface Props {
  label: string;
  value: string;
  /** التغير مكتوباً، مثل +12% */
  change?: { text: string; good: boolean };
  /** بم تُقارن القيمة */
  comparedTo?: string;
}

export function StatCard({ label, value, change, comparedTo }: Props) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {change && <p className={`text-sm font-bold ${change.good ? "text-success" : "text-danger"}`}>{change.text}</p>}
      {comparedTo && <p className="text-xs text-muted">{comparedTo}</p>}
    </div>
  );
}
