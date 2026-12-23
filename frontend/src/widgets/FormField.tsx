import { useId, type InputHTMLAttributes, type SelectHTMLAttributes } from "react";

interface Common {
  label: string;
  error?: string;
}

type Props = Common &
  (
    | ({ as?: "input" } & InputHTMLAttributes<HTMLInputElement>)
    | ({ as: "select"; options: { value: string; label: string }[] } & SelectHTMLAttributes<HTMLSelectElement>)
  );

/** يستبعد خصائص المكون قبل تمرير الباقي إلى عنصر HTML */
function omitOwn<T extends Common & { as?: string }>(props: T): Omit<T, "as" | "label" | "error"> {
  const rest: Partial<T> = { ...props };
  delete rest.as;
  delete rest.label;
  delete rest.error;
  return rest as Omit<T, "as" | "label" | "error">;
}

const control = "min-h-11 w-full rounded-md border bg-bg px-3";

export function FormField(props: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  const shared = {
    id,
    className: `${control} ${props.error ? "border-danger" : "border-input"}`,
    "aria-invalid": Boolean(props.error),
    "aria-describedby": props.error ? errorId : undefined,
  };

  function renderControl() {
    if (props.as === "select") {
      const { options, ...rest } = omitOwn(props);
      return (
        <select {...rest} {...shared}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }
    return <input {...omitOwn(props)} {...shared} />;
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id}>{props.label}</label>
      {renderControl()}
      {props.error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}
