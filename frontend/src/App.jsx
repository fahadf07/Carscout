import { useCallback, useEffect, useState } from 'react';
import FilterSidebar from './components/FilterSidebar.jsx';
import ListingCard from './components/ListingCard.jsx';
import VehicleModal from './components/VehicleModal.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import { getFacets, getVehicles } from './api.js';
import { toQuery, useUrlState } from './useUrlState.js';

const SORTS = [
  ['recommended', 'Recommended'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['mileage_asc', 'Lowest mileage'],
  ['year_desc', 'Newest year'],
  ['distance_asc', 'Nearest'],
];

function savedUnit() {
  try {
    return localStorage.getItem('unit') === 'mi' ? 'mi' : 'km';
  } catch {
    return 'km';
  }
}

export default function App() {
  const { filters, carId, setFilters, openCar, closeCar } = useUrlState();
  const [facets, setFacets] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatRequest, setChatRequest] = useState(null);
  const [unit, setUnit] = useState(savedUnit);
  const query = toQuery(filters);

  useEffect(() => {
    try { localStorage.setItem('unit', unit); } catch { /* storage is optional */ }
  }, [unit]);

  useEffect(() => {
    getFacets().then(setFacets).catch((e) => setError(e.message));
  }, [attempt]);

  useEffect(() => {
    const controller = new AbortController();
    getVehicles(query, controller.signal)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => e.name !== 'AbortError' && setError(e.message));
    return () => controller.abort();
  }, [query, attempt]);

  // Accepts an object or an updater function, always based on the current URL.
  const updateFilters = useCallback((next) => {
    if (typeof next !== 'function') return setFilters(next);
    const params = new URLSearchParams(window.location.search);
    params.delete('car');
    setFilters(next(Object.fromEntries(params)));
  }, [setFilters]);

  const ask = (text, aboutId) => {
    closeCar();
    setChatOpen(true);
    setChatRequest({ text, aboutId, n: Date.now() });
  };

  const active = Object.keys(filters).filter((k) => k !== 'sort').length;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <p className="text-xl font-extrabold tracking-tight">Car<span className="text-blue-600">Scout</span></p>
          <p className="text-sm text-slate-500">Demo marketplace · fictional listings</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 pb-28 lg:grid-cols-[18rem_1fr]">
        <aside>
          <div className="flex gap-2 lg:hidden">
            <button onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className="field !w-auto font-semibold">
              {showFilters ? 'Hide filters' : 'Show filters'}{active > 0 && ` (${active})`}
            </button>
          </div>
          <div className={`${showFilters ? 'mt-3 block' : 'hidden'} rounded-2xl border border-slate-200 bg-white px-4 lg:block`}>
            <div className="flex items-center justify-between pt-4">
              <h2 className="font-bold">Filters</h2>
              {active > 0 && <button onClick={() => setFilters(filters.sort ? { sort: filters.sort } : {})} className="text-sm font-semibold text-blue-700">Reset</button>}
            </div>
            {facets && <FilterSidebar facets={facets} filters={filters} setFilters={updateFilters} unit={unit} setUnit={setUnit} />}
          </div>
        </aside>

        <section aria-label="Listings">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-lg font-semibold">{data ? `${data.total} ${data.total === 1 ? 'vehicle' : 'vehicles'}` : 'Loading…'}</h1>
            <select className="field !w-auto" aria-label="Sort by" value={filters.sort ?? 'recommended'} onChange={(e) => updateFilters((f) => ({ ...f, sort: e.target.value === 'recommended' ? '' : e.target.value }))}>
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          {error && (
            <div role="alert" className="mb-4 flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
              <button onClick={() => setAttempt((a) => a + 1)} className="font-semibold underline">Retry</button>
            </div>
          )}
          {data?.warnings.map((w) => <p key={w} className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{w}</p>)}
          {data?.total === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">No vehicles match. Try widening your price, mileage or location.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data?.results.map((car) => (
              <ListingCard key={car.id} car={car} unit={unit} hasOrigin={Boolean(data.filters.postal) && !data.warnings.length} onOpen={openCar} />
            ))}
          </div>
        </section>
      </main>

      {carId && <VehicleModal id={carId} unit={unit} onClose={closeCar} onAsk={ask} />}
      <ChatWidget
        open={chatOpen}
        setOpen={setChatOpen}
        request={chatRequest}
        filters={filters}
        viewingId={carId}
        unit={unit}
        onApplyFilters={setFilters}
        onOpenCar={openCar}
      />
    </div>
  );
}
