import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-primary text-on-primary border-primary shadow-sm hover:opacity-90",
  secondary: "bg-bg text-text border-input hover:bg-surface",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
}

export function Button({ variant = "primary", type = "button", className = "", ...props }: Props) {
  return (
    <button
      type={type}
      data-variant={variant}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-5 font-bold transition disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
