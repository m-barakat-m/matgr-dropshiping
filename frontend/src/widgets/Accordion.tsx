import type { ReactNode } from "react";

export function Accordion({ items }: { items: { key: string; title: string; content: ReactNode }[] }) {
  return (
    <div className="divide-y divide-line rounded-lg border border-line">
      {items.map((item) => (
        <details key={item.key} className="px-4">
          <summary className="min-h-11 cursor-pointer py-2 font-bold">{item.title}</summary>
          <div className="pb-3">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
