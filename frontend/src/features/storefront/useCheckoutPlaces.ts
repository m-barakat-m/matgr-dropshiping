import { listCities, listCountries, listGovernorates, type Place } from "@/features/geo/api";
import { sampleCountries, sampleGovernorates } from "@/features/geo/sample";
import { API_URL } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { getShippingPrice, getStoreCountry } from "./api";

const none: Place[] = [];
/** سعر ثابت لوضع المعاينة */
const SAMPLE_SHIPPING = 60;

const loadCountries = () => listCountries();
const loadGovernorates = (countryId: string) => (countryId ? listGovernorates(countryId) : Promise.resolve(none));
const loadCities = (governorateId: string) => (governorateId ? listCities(governorateId) : Promise.resolve(none));

/** المفتاح يحمل المحافظة حتى لا يظهر سعر محافظة سابقة */
async function loadShipping(key: string) {
  const [subdomain = "", governorateId = ""] = key.split("|");
  if (!governorateId) return { key, price: null };
  const result = await getShippingPrice(subdomain, governorateId);
  return { key, price: result ? Number(result.price) : null };
}

/** قوائم العنوان وسعر الشحن. دون خادم تُعرض عينة، والمدينة تُكتب يدوياً */
export function useCheckoutPlaces(subdomain: string, governorateId: string) {
  const store = useResource(API_URL ? subdomain : undefined, getStoreCountry, null);
  const countries = useResource(API_URL || undefined, loadCountries, sampleCountries);
  // العميل لا يختار الدولة: دولة المتجر، وإن لم يرسلها الخادم فمصر
  const countryId = store.data === undefined ? "" : (store.data ?? countries.data?.find((country) => country.name.en === "Egypt")?.id ?? "");
  const governorates = useResource(API_URL ? countryId : undefined, loadGovernorates, sampleGovernorates[countryId] ?? none);
  const cities = useResource(API_URL ? governorateId : undefined, loadCities, none);
  const key = `${subdomain}|${governorateId}`;
  const shipping = useResource(API_URL ? key : undefined, loadShipping, {
    key,
    price: governorateId ? SAMPLE_SHIPPING : null,
  });
  return {
    governorates: governorates.data ?? none,
    cities: cities.data ?? none,
    /** undefined أثناء التحميل، و null لا يوجد شحن */
    shipping: shipping.data?.key === key ? shipping.data.price : undefined,
    failure: countries.failure ?? governorates.failure ?? cities.failure ?? shipping.failure,
    retry: () => [countries, governorates, cities, shipping].forEach((resource) => resource.reload()),
  };
}
