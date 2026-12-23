export function Avatar({ name }: { name: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-on-primary"
    >
      {Array.from(name.trim())[0]}
    </span>
  );
}
