import { useEffect, useState } from 'react';
import { toKm, toUnit } from '../format.js';

const SWATCH = {
  Black: '#1f2328', White: '#ffffff', Silver: '#b9bfc7', Grey: '#70777f', Red: '#b3262e',
  Blue: '#2457a6', Green: '#3d6b4f', Orange: '#d9681f', Yellow: '#e3b51c',
};

const Section = ({ label, children }) => (
  <fieldset className="border-b border-slate-200 py-4">
    <legend className="float-left mb-2 w-full text-sm font-semibold">{label}</legend>
    <div className="clear-both space-y-2">{children}</div>
  </fieldset>
);

/** Text input that waits for a pause in typing, and follows outside changes (URL, AI agent). */
function DelayedInput({ value = '', onCommit, label, ...props }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  useEffect(() => {
    if (String(draft) === String(value)) return;
    const timer = setTimeout(() => onCommit(draft), 450);
    return () => clearTimeout(timer);
  }, [draft, value, onCommit]);
  return <input className="field" aria-label={label} placeholder={label} value={draft} onChange={(e) => setDraft(e.target.value)} {...props} />;
}

function Chips({ options, selected = [], onChange, swatches }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const on = selected.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((s) => s !== option) : [...selected, option])}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${on ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white hover:border-slate-500'}`}
          >
            {swatches && <span className="size-3 rounded-full border border-slate-300" style={{ background: SWATCH[option] }} />}
            {option}
          </button>
        );
      })}
    </div>
  );
}

export default function FilterSidebar({ facets, filters, setFilters, unit, setUnit }) {
  // Commit against the latest URL so two delayed inputs cannot overwrite each other.
  const set = (key, value) => setFilters((current) => {
    const next = { ...current, [key]: value };
    if (key === 'make') delete next.model;
    return next;
  });
  const number = (key, label) => (
    <DelayedInput type="number" min="0" inputMode="numeric" label={label} value={filters[key] ?? ''} onCommit={(v) => set(key, v)} />
  );

  return (
    <div>
      <Section label="Keywords">
        <DelayedInput label="e.g. sunroof, lowered" value={filters.q ?? ''} onCommit={(v) => set('q', v)} />
      </Section>
      <Section label="Make and model">
        <select className="field" aria-label="Make" value={filters.make ?? ''} onChange={(e) => set('make', e.target.value)}>
          <option value="">Any make</option>
          {Object.keys(facets.makes).map((m) => <option key={m}>{m}</option>)}
        </select>
        <select className="field" aria-label="Model" disabled={!filters.make} value={filters.model ?? ''} onChange={(e) => set('model', e.target.value)}>
          <option value="">Any model</option>
          {(facets.makes[filters.make] ?? []).map((m) => <option key={m}>{m}</option>)}
        </select>
      </Section>
      <Section label="Price (CAD)">
        <div className="flex gap-2">{number('minPrice', 'Min')}{number('maxPrice', 'Max')}</div>
      </Section>
      <Section label="Year">
        <div className="flex gap-2">{number('minYear', 'From')}{number('maxYear', 'To')}</div>
      </Section>
      <Section label="Maximum mileage">
        <div className="flex gap-2">
          <DelayedInput
            type="number" min="0" label="Any"
            value={filters.maxKm ? toUnit(Number(filters.maxKm), unit) : ''}
            onCommit={(v) => set('maxKm', v === '' ? '' : toKm(Number(v), unit))}
          />
          <select className="field !w-24" aria-label="Distance unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="km">km</option>
            <option value="mi">miles</option>
          </select>
        </div>
      </Section>
      <Section label="Location">
        <DelayedInput label="Postal code, e.g. M5V" maxLength={7} value={filters.postal ?? ''} onCommit={(v) => set('postal', v.toUpperCase())} />
        <select className="field" aria-label="Search radius" disabled={!filters.postal} value={filters.radiusKm ?? ''} onChange={(e) => set('radiusKm', e.target.value)}>
          <option value="">Any distance</option>
          {[...new Set([25, 50, 100, 250, 500, Number(filters.radiusKm) || 25])].sort((a, b) => a - b).map((km) => (
            <option key={km} value={km}>Within {toUnit(km, unit)} {unit}</option>
          ))}
        </select>
      </Section>
      {[
        ['Body style', 'bodyStyle', facets.bodyStyles],
        ['Exterior color', 'color', facets.colors],
        ['Transmission', 'transmission', facets.transmissions],
        ['Drivetrain', 'drivetrain', facets.drivetrains],
        ['Fuel type', 'fuelType', facets.fuelTypes],
        ['Seller', 'sellerType', ['Dealer', 'Private']],
      ].map(([label, key, options]) => (
        <Section key={key} label={label}>
          <Chips
            options={options}
            swatches={key === 'color'}
            selected={[filters[key] ?? []].flat()}
            onChange={(values) => set(key, key === 'sellerType' ? values.at(-1) ?? '' : values)}
          />
        </Section>
      ))}
    </div>
  );
}
