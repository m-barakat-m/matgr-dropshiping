import { useId } from "react";

interface Props {
  legend: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  error?: string;
}

export function CheckboxGroup({ legend, options, selected, onChange, error }: Props) {
  const errorId = useId();
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1">{legend}</legend>
      <div className="grid gap-x-3 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-5"
              checked={selected.includes(option.value)}
              onChange={(event) =>
                onChange(event.target.checked
                  ? [...selected, option.value]
                  : selected.filter((value) => value !== option.value))
              }
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
