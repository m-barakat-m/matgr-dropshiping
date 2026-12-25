import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import type { loadGeo } from '../geo/geo.ts';
import { HttpError, invalid, readBody, send, text, type Body } from './http.ts';

interface Zone { id: string; countryId: string; name: string; price: string; isActive: boolean; governorateIds: string[] }
interface Shipping { countries: Map<string, string>; zones: Zone[] }

function price(body: Body): string {
  const value = text(body, 'price', 1, 12).trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) throw invalid('price');
  return value;
}

export function createShippingRoutes(geo: ReturnType<typeof loadGeo>) {
  const stores = new Map<string, Shipping>();
  const hasCountry = (id: string) => geo.countries().some((c) => c.id === id);

  function zoneFrom(body: Body, shipping: Shipping, id: string): Zone {
    const countryId = text(body, 'countryId');
    const ids = body.governorateIds;
    const known = new Set(geo.governorates(countryId).map((g) => g.id));
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((g): g is string => known.has(g as string))) {
      throw invalid('governorateIds');
    }
    if (shipping.zones.some((z) => z.id !== id && z.governorateIds.some((g) => ids.includes(g)))) {
      throw new HttpError(409, 'GOVERNORATE_ALREADY_ZONED');
    }
    return { id, countryId, name: text(body, 'name', 1, 100), price: price(body),
      isActive: body.isActive !== false, governorateIds: [...new Set(ids)] };
  }

  /** المستدعي تحقق من الملكية وصلاحية shipping:manage */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, storeId: string, path: string[],
  ): Promise<void> {
    const shipping = stores.get(storeId) ?? { countries: new Map(), zones: [] };
    stores.set(storeId, shipping);
    const [group, id] = path;
    const method = request.method;

    if (!group && method === 'GET') {
      const countries = [...shipping.countries].map(([countryId, value]) => ({ countryId, price: value }));
      return send(response, 200, { countries, zones: shipping.zones });
    }
    if (group === 'countries' && id && method === 'PUT') {
      if (!hasCountry(id)) throw new HttpError(404, 'NOT_FOUND');
      shipping.countries.set(id, price(await readBody(request)));
      return send(response, 204);
    }
    if (group === 'countries' && id && method === 'DELETE') {
      shipping.countries.delete(id);
      return send(response, 204);
    }
    if (group === 'zones' && !id && method === 'POST') {
      const zone = zoneFrom(await readBody(request), shipping, randomUUID());
      shipping.zones.push(zone);
      return send(response, 201, zone);
    }
    if (group === 'zones' && id && (method === 'PATCH' || method === 'DELETE')) {
      const index = shipping.zones.findIndex((z) => z.id === id);
      if (index < 0) throw new HttpError(404, 'NOT_FOUND');
      if (method === 'DELETE') {
        shipping.zones.splice(index, 1);
        return send(response, 204);
      }
      const body = await readBody(request);
      shipping.zones[index] = zoneFrom({ ...shipping.zones[index]!, ...body }, shipping, id);
      return send(response, 200, shipping.zones[index]);
    }
    throw new HttpError(404, 'NOT_FOUND');
  };
}
