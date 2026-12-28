import { DOTS, type ReliabilityLevel } from "./reliability";

/** المخاطرة العالية مربعة، حتى لا يعتمد التمييز على اللون وحده */
const styles: Record<ReliabilityLevel, string> = {
  new: "rounded-full border-input",
  good: "rounded-full border-success bg-success",
  medium: "rounded-full border-warning bg-warning",
  risk: "rounded-xs border-danger bg-danger",
};

export function ReliabilityDots({ level, filled, label }: { level: ReliabilityLevel; filled: number; label: string }) {
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex items-center gap-1">
      {Array.from({ length: DOTS }, (_, index) => (
        <span key={index} className={`size-3 border ${index < filled ? styles[level] : "rounded-full border-input"}`} />
      ))}
    </span>
  );
}
