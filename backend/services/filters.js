export const SORTS = ['recommended', 'price_asc', 'price_desc', 'mileage_asc', 'year_desc', 'distance_asc'];
const TEXT = ['make', 'model', 'sellerType', 'q'];
const LISTS = ['bodyStyle', 'color', 'transmission', 'drivetrain', 'fuelType'];
const NUMBERS = ['minPrice', 'maxPrice', 'minYear', 'maxYear', 'maxKm', 'radiusKm'];

/** Turns query strings or AI tool arguments into one clean filter object. */
export function normalizeFilters(input = {}) {
  const out = {};
  for (const key of TEXT) {
    const value = [input[key]].flat()[0];
    if (typeof value === 'string' && value.trim()) out[key] = value.trim().slice(0, 100);
  }
  for (const key of LISTS) {
    const values = [input[key]].flat().filter((v) => typeof v === 'string')
      .flatMap((v) => v.split(',')).map((v) => v.trim()).filter(Boolean);
    if (values.length) out[key] = values;
  }
  for (const key of NUMBERS) {
    const raw = [input[key]].flat()[0];
    const n = Number(raw);
    if (raw !== null && raw !== undefined && raw !== '' && Number.isFinite(n) && n >= 0) out[key] = n;
  }
  const postal = [input.postal].flat()[0];
  if (typeof postal === 'string' && postal.trim()) out.postal = postal.trim().toUpperCase().slice(0, 7);
  if (SORTS.includes(input.sort)) out.sort = input.sort;
  return out;
}
