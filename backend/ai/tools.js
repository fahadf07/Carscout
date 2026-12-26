import { inventory } from '../services/inventoryService.js';
import { SORTS, normalizeFilters } from '../services/filters.js';

const field = (type, description, extra = {}) => ({ type, description, ...extra });
const list = (description, items) => ({ type: 'array', description, items: { type: 'string', enum: items } });

// Plain JSON Schema with every property optional, which Gemini, Groq and Ollama all accept.
const tool = (name, description, properties) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties } },
});

export async function buildTools() {
  const facets = await inventory.getFacets();
  const filterProps = {
    make: field('string', `One of: ${Object.keys(facets.makes).join(', ')}`),
    model: field('string', `Models by make: ${JSON.stringify(facets.makes)}`),
    minPrice: field('number', 'CAD'),
    maxPrice: field('number', 'CAD'),
    minYear: field('integer', 'Model year'),
    maxYear: field('integer', 'Model year'),
    maxKm: field('number', 'Maximum odometer reading in kilometres'),
    bodyStyle: list('Body styles', facets.bodyStyles),
    color: list('Exterior colors', facets.colors),
    transmission: list('Transmissions. CVT is also an automatic.', facets.transmissions),
    drivetrain: list('Drivetrains. Trucks use 4WD.', facets.drivetrains),
    fuelType: list('Fuel types', facets.fuelTypes),
    sellerType: field('string', 'Seller type', { enum: ['Dealer', 'Private'] }),
    postal: field('string', 'Ontario postal code or first 3 characters, only if the user gave one'),
    radiusKm: field('number', 'Search radius; needs postal'),
    sort: field('string', 'Sort order', { enum: SORTS }),
  };

  return [
    tool('search_inventory', 'Search real listings. Call this before recommending or describing any specific car for sale.', {
      ...filterProps,
      keywords: field('string', 'Space-separated soft preferences such as "lowered sport tinted". Ranks results, never excludes them.'),
    }),
    tool('apply_filters', 'Update the filters on the website. Use only when the user asks to see or show cars on the page. Replaces all current filters.', filterProps),
  ];
}

const summary = (l, keywordHits) => ({
  id: l.id, title: `${l.year} ${l.make} ${l.model} ${l.trim}`, price: l.price, mileageKm: l.mileageKm,
  bodyStyle: l.bodyStyle, drivetrain: l.drivetrain, transmission: l.transmission, fuelType: l.fuelType,
  color: l.exteriorColor, city: l.city, distanceKm: l.distanceKm, seller: l.sellerType,
  highlights: l.highlights, description: l.description,
  ...(keywordHits.length && { matchedKeywords: keywordHits }),
});

/** Runs one tool call. `actions` collects UI changes to send back to the browser. */
export async function runTool(name, args, actions) {
  if (name === 'search_inventory') {
    const { keywords, ...rest } = args;
    const { total, results, warnings } = await inventory.search(rest);
    const terms = String(keywords ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const ranked = results
      .map((l) => {
        const text = [l.trim, l.description, ...l.highlights].join(' ').toLowerCase();
        return { l, hits: terms.filter((t) => text.includes(t)) };
      })
      .sort((a, b) => b.hits.length - a.hits.length);
    return { total, warnings, listings: ranked.slice(0, 6).map(({ l, hits }) => summary(l, hits)) };
  }

  if (name === 'apply_filters') {
    const filters = normalizeFilters(args);
    const { total, warnings } = await inventory.search(filters);
    actions.filters = filters;
    return { applied: filters, matchingListings: total, warnings };
  }

  return { error: `Unknown tool ${name}` };
}
