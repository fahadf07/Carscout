import CarImage from './CarImage.jsx';
import { badges, distance, money, title } from '../format.js';

export default function ListingCard({ car, unit, hasOrigin, onOpen }) {
  return (
    <button
      onClick={() => onOpen(car.id)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-blue-600"
    >
      <CarImage src={car.images[0]} alt={title(car)} className="aspect-[8/5] w-full" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-semibold leading-snug group-hover:text-blue-700">{title(car)}</h3>
        <p className="text-2xl font-bold tracking-tight">{money(car.price)}</p>
        <p className="text-sm text-slate-600">{distance(car.mileageKm, unit)} · {car.transmission}</p>
        <p className="text-sm text-slate-500">
          {car.city}, {car.province} · {distance(car.distanceKm, unit)} {hasOrigin ? 'away' : 'from Toronto'}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {badges(car).map((b) => (
            <span key={b} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{b}</span>
          ))}
        </div>
      </div>
    </button>
  );
}
