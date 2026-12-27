import { readFileSync } from 'node:fs';

export interface Place { id: string; name: { ar: string; en: string } }
interface Row extends Place { parentId: string; type: string; order: number }

/** سطر CSV بحقول قد تكون بين علامتي اقتباس */
const fields = (line: string): string[] =>
  [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)]
    .map((match) => match[1]!.replace(/^"|"$/g, '').replace(/""/g, '"'));

export function loadGeo(file: URL = new URL('../../../data/geo/locations.csv', import.meta.url)) {
  const [header = '', ...lines] = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const columns = fields(header);
  const rows: Row[] = lines.map((line) => {
    const values = fields(line);
    const get = (column: string) => values[columns.indexOf(column)] ?? '';
    return { id: get('id'), parentId: get('parent_id'), type: get('type'), order: Number(get('sort_order')),
      name: { ar: get('name_ar'), en: get('name_en') } };
  });
  const list = (match: (row: Row) => boolean): Place[] =>
    rows.filter(match).sort((a, b) => a.order - b.order).map(({ id, name }) => ({ id, name }));
  return {
    /** دولة المحافظة واسماهما، أو null */
    locate: (governorateId: string) => {
      const governorate = rows.find((row) => row.id === governorateId && row.type === 'governorate');
      const country = governorate && rows.find((row) => row.id === governorate.parentId);
      return country ? { countryId: country.id, country: country.name, governorate: governorate.name } : null;
    },
    countries: () => list((row) => row.type === 'country'),
    governorates: (countryId: string) => list((row) => row.type === 'governorate' && row.parentId === countryId),
    cities: (governorateId: string) => list((row) => row.type === 'city' && row.parentId === governorateId),
  };
}
