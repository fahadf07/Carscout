import { useEffect, useRef, useState } from 'react';
import CarImage from './CarImage.jsx';
import { getVehicle } from '../api.js';
import { badges, distance, money, title } from '../format.js';

export default function VehicleModal({ id, unit, onClose, onAsk }) {
  const [car, setCar] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);
  const dialog = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setCar(null);
    setError('');
    setPhoto(0);
    getVehicle(id, controller.signal).then(setCar).catch((e) => e.name !== 'AbortError' && setError(e.message));
    return () => controller.abort();
  }, [id]);

  // A native modal dialog handles focus trapping and Escape.
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      element.close();
    };
  }, []);

  const step = (by) => setPhoto((p) => (p + by + car.images.length) % car.images.length);

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="m-auto max-h-[92dvh] w-[min(56rem,94vw)] overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/60"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
        <h2 className="text-lg font-semibold">{car ? title(car) : 'Listing'}</h2>
        <button onClick={onClose} className="rounded-lg px-3 py-1 text-sm font-medium hover:bg-slate-100">Close ✕</button>
      </div>
      {!car ? (
        <p className="p-8 text-center text-slate-500">{error || 'Loading…'}</p>
      ) : (
        <div className="grid gap-6 p-5 md:grid-cols-5">
          <div className="md:col-span-3">
            <div className="relative">
              <CarImage src={car.images[photo]} alt={`${title(car)}, photo ${photo + 1}`} className="aspect-[8/5] w-full rounded-xl" />
              {[['‹', -1, 'left-2', 'Previous photo'], ['›', 1, 'right-2', 'Next photo']].map(([icon, by, side, label]) => (
                <button key={label} aria-label={label} onClick={() => step(by)} className={`absolute top-1/2 ${side} size-9 -translate-y-1/2 rounded-full bg-white/90 text-xl shadow`}>{icon}</button>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {car.images.map((src, i) => (
                <button key={src} onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} className={`overflow-hidden rounded-lg border-2 ${i === photo ? 'border-blue-600' : 'border-transparent'}`}>
                  <CarImage src={src} alt="" className="aspect-[8/5] w-full" />
                </button>
              ))}
            </div>
            <h3 className="mt-5 font-semibold">Description</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{car.description}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {car.highlights.map((h) => <li key={h} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">{h}</li>)}
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="text-3xl font-bold">{money(car.price)}</p>
            <p className="mt-1 text-sm text-slate-500">{badges(car).join(' · ')}</p>
            <button onClick={() => onAsk(`What should I know and check before buying this ${title(car)}?`, car.id)} className="mt-4 w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Ask the AI advisor about this car
            </button>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {[
                ['Mileage', distance(car.mileageKm, unit)],
                ['Body style', car.bodyStyle],
                ['Drivetrain', car.drivetrain],
                ['Transmission', car.transmission],
                ['Fuel type', car.fuelType],
                ['Exterior', car.exteriorColor],
                ['Interior', car.interiorColor],
                ['Location', `${car.city}, ${car.province} ${car.postalCode}`],
                ['Seller', car.sellerType === 'Private' ? 'Private seller' : `${car.sellerName} (dealer)`],
                ['Listing ID', car.id],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </dialog>
  );
}
