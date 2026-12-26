import { useCallback, useEffect, useState } from 'react';

const LISTS = ['bodyStyle', 'color', 'transmission', 'drivetrain', 'fuelType'];

const read = () => {
  const params = new URLSearchParams(window.location.search);
  const state = {};
  for (const [key, value] of params) state[key] = LISTS.includes(key) ? value.split(',') : value;
  return state;
};

export function toQuery(state) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) {
    const text = Array.isArray(value) ? value.join(',') : String(value ?? '');
    if (text) params.set(key, text);
  }
  return params.toString();
}

/** The URL is the single source of truth for filters and the open listing (`car`). */
export function useUrlState() {
  const [state, setState] = useState(read);

  useEffect(() => {
    const onPop = () => setState(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const write = useCallback((next, push = false) => {
    const query = toQuery(next);
    const url = query ? `?${query}` : window.location.pathname;
    window.history[push ? 'pushState' : 'replaceState'](push ? { openedHere: true } : window.history.state, '', url);
    setState(read());
  }, []);

  const { car: carId = null, ...filters } = state;

  return {
    filters,
    carId,
    setFilters: useCallback((next) => {
      const car = read().car;
      write(car ? { ...next, car } : next);
    }, [write]),
    openCar: useCallback((id) => write({ ...read(), car: id }, !read().car), [write]),
    closeCar: useCallback(() => {
      const { car, ...rest } = read();
      if (!car) return;
      // If we pushed the listing entry, go back so the Back button stays predictable.
      if (window.history.state?.openedHere) window.history.back();
      else write(rest);
    }, [write]),
  };
}
