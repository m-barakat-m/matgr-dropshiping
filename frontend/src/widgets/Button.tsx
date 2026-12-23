import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-primary text-on-primary border-primary",
  secondary: "bg-surface text-text border-input",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
}

export function Button({ variant = "primary", type = "button", className = "", ...props }: Props) {
  return (
    <button
      type={type}
      className={`min-h-11 rounded-md border px-4 disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
