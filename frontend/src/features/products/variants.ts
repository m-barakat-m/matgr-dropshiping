export interface ProductOption {
  name: string;
  /** قيم مفصولة بفاصلة عربية أو لاتينية */
  values: string;
}

export function parseValues(values: string): string[] {
  return [...new Set(values.split(/[,،]/).map((value) => value.trim()).filter(Boolean))];
}

/** كل التوليفات الممكنة، مثل: S / أحمر */
export function buildVariants(options: ProductOption[]): string[] {
  const lists = options.map((option) => parseValues(option.values)).filter((list) => list.length > 0);
  if (lists.length === 0) return [];
  return lists
    .reduce<string[][]>((rows, list) => rows.flatMap((row) => list.map((value) => [...row, value])), [[]])
    .map((row) => row.join(" / "));
}
