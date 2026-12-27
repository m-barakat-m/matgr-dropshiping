export interface Option { name: string; values: { value: string; price?: string }[] }
export interface Variant { values: string[]; price?: string; stock: number }

/** سعر التوليفة، ثم أعلى سعر خاص بين قيمها، ثم سعر المنتج */
export function resolvePrice(basePrice: string, options: readonly Option[], variant: Variant): string {
  if (variant.price !== undefined) return variant.price;
  const special = variant.values.flatMap((value, index) => {
    const price = options[index]?.values.find((v) => v.value === value)?.price;
    return price === undefined ? [] : [price];
  });
  return special.reduce((top, price) => (Number(price) > Number(top) ? price : top), special[0] ?? basePrice);
}
