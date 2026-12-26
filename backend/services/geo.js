// Approximate coordinates for Ontario postal code prefixes. Swap for a geocoding API in production.
const PREFIXES = {
  M: [43.6532, -79.3832], M1: [43.7764, -79.2578], M2: [43.7615, -79.4111], M9: [43.6435, -79.5656],
  L: [43.589, -79.6441], L1: [43.8975, -78.9429], L2: [43.1594, -79.2469], L3: [43.8561, -79.337],
  L4: [43.8, -79.53], L4M: [44.3894, -79.6903], L4N: [44.3894, -79.6903], L5: [43.589, -79.6441],
  L6: [43.6853, -79.7599], L6H: [43.4675, -79.6877], L6J: [43.4675, -79.6877], L6K: [43.4675, -79.6877],
  L6L: [43.4675, -79.6877], L6M: [43.4675, -79.6877], L7: [43.3255, -79.799], L8: [43.2557, -79.8711],
  L9: [43.2187, -79.9872],
  K: [45.4215, -75.6972], K7: [44.2312, -76.486], K8: [44.1628, -77.3832], K9: [44.3091, -78.3197],
  N: [42.9849, -81.2453], N1: [43.5448, -80.2482], N2: [43.4516, -80.4925], N3: [43.1394, -80.2644],
  N7: [42.9745, -82.4066], N8: [42.3149, -83.0364], N9: [42.3149, -83.0364],
  P: [46.4917, -80.993], P7: [48.3809, -89.2477],
};

export function lookupPostalCode(postal) {
  const code = String(postal ?? '').toUpperCase().replace(/\s+/g, '');
  if (!/^[KLMNP]\d[A-Z](\d[A-Z]\d)?$/.test(code)) return null;
  const hit = PREFIXES[code.slice(0, 3)] ?? PREFIXES[code.slice(0, 2)] ?? PREFIXES[code[0]];
  return { lat: hit[0], lng: hit[1] };
}

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
