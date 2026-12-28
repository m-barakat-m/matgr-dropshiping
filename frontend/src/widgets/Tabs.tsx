"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export function Tabs({ label, items }: { label: string; items: { key: string; title: string; content: ReactNode }[] }) {
  const { i18n } = useTranslation();
  const id = useId();
  const [active, setActive] = useState(0);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const forward = i18n.dir() === "rtl" ? "ArrowLeft" : "ArrowRight";
    const backward = i18n.dir() === "rtl" ? "ArrowRight" : "ArrowLeft";
    const step = event.key === forward ? 1 : event.key === backward ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + items.length) % items.length;
    setActive(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2 border-b border-line" onKeyDown={onKeyDown}>
        {items.map((item, index) => (
          <button
            key={item.key}
            id={`${id}-tab-${item.key}`}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-controls={`${id}-panel-${item.key}`}
            tabIndex={index === active ? 0 : -1}
            className={`min-h-11 border-b-2 px-3 ${index === active ? "border-primary font-bold" : "border-transparent text-muted"}`}
            onClick={() => setActive(index)}
          >
            {item.title}
          </button>
        ))}
      </div>
      {items.map((item, index) => (
        <div
          key={item.key}
          id={`${id}-panel-${item.key}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${item.key}`}
          hidden={index !== active}
          className="pt-4"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
