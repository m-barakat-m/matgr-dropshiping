import { useState, type FormEvent } from "react";

export type AuthMode = "login" | "signup";
export type Field = "name" | "email" | "password";
export type FieldError = "required" | "email" | "password";

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const isPassword = (value: string) => value.length >= 8 && value.length <= 128;

export function validate(mode: AuthMode, values: Record<Field, string>): Partial<Record<Field, FieldError>> {
  const errors: Partial<Record<Field, FieldError>> = {};
  if (mode === "signup" && !values.name.trim()) errors.name = "required";
  if (!values.email.trim()) errors.email = "required";
  else if (!isEmail(values.email)) errors.email = "email";
  if (!values.password) errors.password = "required";
  else if (mode === "signup" && !isPassword(values.password)) errors.password = "password";
  return errors;
}

export function useAuthForm(mode: AuthMode, onValid: (values: Record<Field, string>) => void) {
  const [values, setValues] = useState<Record<Field, string>>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, FieldError>>>({});

  return {
    values,
    errors,
    set: (field: Field, value: string) => setValues((current) => ({ ...current, [field]: value })),
    submit(event: FormEvent) {
      event.preventDefault();
      const found = validate(mode, values);
      setErrors(found);
      if (Object.keys(found).length === 0) onValid(values);
    },
  };
}
