const KM_PER_MILE = 1.609344;

export const money = (n) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(n);

export const toUnit = (km, unit) => Math.round(unit === 'mi' ? km / KM_PER_MILE : km);
export const toKm = (value, unit) => Math.round(unit === 'mi' ? value * KM_PER_MILE : value);
export const distance = (km, unit) => `${toUnit(km, unit).toLocaleString('en-CA')} ${unit}`;

export const title = (car) => `${car.year} ${car.make} ${car.model} ${car.trim}`;

export function badges(car) {
  return [
    car.drivetrain,
    car.fuelType !== 'Gasoline' && car.fuelType,
    car.transmission === 'Manual' && 'Manual',
    car.mileageKm < 40000 && 'Low mileage',
    car.sellerType === 'Private' ? 'Private seller' : 'Dealer',
  ].filter(Boolean);
}
