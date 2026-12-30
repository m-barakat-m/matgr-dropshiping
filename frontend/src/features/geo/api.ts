import { request } from "@/lib/api";

/** عنصر جغرافي، والاسم بمفاتيح اللغات كما في docs/13-geo-data.md */
export interface Place {
  id: string;
  name: Record<string, string>;
}

export const listCountries = () => request<Place[]>("/geo/countries");
export const listGovernorates = (countryId: string) => request<Place[]>(`/geo/countries/${countryId}/governorates`);

export const listCities = (governorateId: string) => request<Place[]>(`/geo/governorates/${governorateId}/cities`);

export const placeName = (place: Place | undefined, locale: string, fallback = "") =>
  place?.name[locale] ?? place?.name.en ?? fallback;
