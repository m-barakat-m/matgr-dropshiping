/** اختيار واحد من قليل، ويؤثر على كل ما تحته */
export function SegmentedControl<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}
          className={`min-h-11 flex-1 whitespace-nowrap rounded-md px-4 ${option.value === value ? "bg-primary font-bold text-on-primary" : "hover:bg-bg"}`}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
