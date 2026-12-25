export interface CountryPrice {
  countryId: string;
  price: string;
}

export interface Zone {
  id: string;
  countryId: string;
  name: string;
  price: string;
  isActive: boolean;
  governorateIds: string[];
}

export interface Shipping {
  countries: CountryPrice[];
  zones: Zone[];
}

export type ZoneBody = Omit<Zone, "id">;

/** صفر أو أكثر، بمنزلتين عشريتين على الأكثر */
export const isPrice = (value: string) => /^\d{1,9}(\.\d{1,2})?$/.test(value.trim());

/** المحافظة لا تدخل في مجموعتين، فتُستبعد محافظات المجموعات الأخرى */
export const takenGovernorates = (zones: Zone[], exceptZoneId?: string) =>
  new Set(zones.filter((zone) => zone.id !== exceptZoneId).flatMap((zone) => zone.governorateIds));

export type ZoneErrors = Partial<Record<"name" | "price" | "governorates", "required" | "price">>;

export function validateZone(body: ZoneBody): ZoneErrors {
  const errors: ZoneErrors = {};
  if (!body.name.trim()) errors.name = "required";
  if (!isPrice(body.price)) errors.price = "price";
  if (body.governorateIds.length === 0) errors.governorates = "required";
  return errors;
}
