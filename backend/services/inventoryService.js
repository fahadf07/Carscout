import { mockProvider } from './providers/mockProvider.js';
import { lookupPostalCode } from './geo.js';
import { normalizeFilters } from './filters.js';

// Register a Marketcheck, Auto.dev or scraper adapter here, then set INVENTORY_PROVIDER in .env.
const providers = { mock: mockProvider };

function provider() {
  const name = process.env.INVENTORY_PROVIDER || 'mock';
  if (!providers[name]) throw new Error(`Unknown INVENTORY_PROVIDER "${name}"`);
  return providers[name];
}

export const inventory = {
  async search(input) {
    const filters = normalizeFilters(input);
    const warnings = [];
    if (filters.postal && !lookupPostalCode(filters.postal)) {
      warnings.push('Postal code not recognized (Ontario only), so the radius was not applied.');
    }
    const results = await provider().search(filters);
    return { total: results.length, results, filters, warnings };
  },
  getById: (id) => provider().getById(id),
  getFacets: () => provider().getFacets(),
};
