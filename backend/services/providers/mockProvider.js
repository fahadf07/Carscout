import { readFile } from 'node:fs/promises';
import { distanceKm, lookupPostalCode } from '../geo.js';

const listings = JSON.parse(await readFile(new URL('../../data/inventory.json', import.meta.url), 'utf8'));
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const oneOf = (wanted, value) => !wanted || wanted.some((w) => same(w, value));
const unique = (key) => [...new Set(listings.map((l) => l[key]))].sort();
const haystack = (l) =>
  [l.year, l.make, l.model, l.trim, l.bodyStyle, l.exteriorColor, l.description, ...l.highlights]
    .join(' ').toLowerCase();

const SORTERS = {
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  mileage_asc: (a, b) => a.mileageKm - b.mileageKm,
  year_desc: (a, b) => b.year - a.year || a.mileageKm - b.mileageKm,
  distance_asc: (a, b) => a.distanceKm - b.distanceKm,
};

/**
 * Provider contract: search(filters), getById(id), getFacets().
 * `filters` is the output of normalizeFilters(). Return listings in the inventory.json shape.
 */
export const mockProvider = {
  async search(f) {
    const origin = f.postal ? lookupPostalCode(f.postal) : null;
    const terms = f.q?.toLowerCase().split(/\s+/) ?? [];

    const results = listings
      .map((l) => (origin ? { ...l, distanceKm: distanceKm(origin, l) } : l))
      .filter((l) =>
        (!f.make || same(l.make, f.make)) &&
        (!f.model || same(l.model, f.model)) &&
        (!f.sellerType || same(l.sellerType, f.sellerType)) &&
        oneOf(f.bodyStyle, l.bodyStyle) &&
        oneOf(f.color, l.exteriorColor) &&
        oneOf(f.transmission, l.transmission) &&
        oneOf(f.drivetrain, l.drivetrain) &&
        oneOf(f.fuelType, l.fuelType) &&
        l.price >= (f.minPrice ?? 0) && l.price <= (f.maxPrice ?? Infinity) &&
        l.year >= (f.minYear ?? 0) && l.year <= (f.maxYear ?? Infinity) &&
        l.mileageKm <= (f.maxKm ?? Infinity) &&
        (!origin || !f.radiusKm || l.distanceKm <= f.radiusKm) &&
        terms.every((t) => haystack(l).includes(t)));

    if (SORTERS[f.sort]) results.sort(SORTERS[f.sort]);
    return results;
  },

  async getById(id) {
    return listings.find((l) => l.id === id) ?? null;
  },

  async getFacets() {
    const makes = Object.fromEntries(unique('make').map((make) => [
      make, [...new Set(listings.filter((l) => l.make === make).map((l) => l.model))].sort(),
    ]));
    return {
      makes,
      bodyStyles: unique('bodyStyle'),
      colors: unique('exteriorColor'),
      transmissions: unique('transmission'),
      drivetrains: unique('drivetrain'),
      fuelTypes: unique('fuelType'),
    };
  },
};
