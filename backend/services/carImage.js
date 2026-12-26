// Generated illustrations so the demo works offline. Real feeds supply photo URLs in `images`.
const PAINT = {
  Black: '#1f2328', White: '#eef0f2', Silver: '#b9bfc7', Grey: '#70777f', Red: '#b3262e',
  Blue: '#2457a6', Green: '#3d6b4f', Orange: '#d9681f', Yellow: '#e3b51c',
};

// Upper body outline per body style; all share the same wheelbase.
const BODY = {
  Sedan: ['M80 370 L85 300 Q100 280 190 272 L275 200 Q290 188 320 188 L455 188 Q485 190 505 205 L580 270 Q700 282 715 310 L720 370 Z', 'M230 270 L298 208 L385 208 L385 270 Z M402 208 L462 208 L535 270 L402 270 Z'],
  SUV: ['M80 370 L85 250 Q90 180 140 165 L470 165 Q500 167 520 185 L590 260 Q700 272 715 305 L720 370 Z', 'M115 255 L130 190 L280 190 L280 255 Z M298 190 L468 190 L545 255 L298 255 Z'],
  Hatchback: ['M110 370 L115 260 L165 195 Q180 180 220 180 L440 180 Q470 182 490 198 L570 268 Q690 280 705 310 L710 370 Z', 'M150 262 L200 203 L330 203 L330 262 Z M348 203 L445 203 L520 262 L348 262 Z'],
  Wagon: ['M70 370 L75 280 L100 200 Q110 185 150 185 L465 185 Q495 187 515 202 L585 268 Q700 280 715 310 L720 370 Z', 'M110 266 L128 207 L290 207 L290 266 Z M308 207 L462 207 L540 266 L308 266 Z'],
  Truck: ['M60 370 L60 270 L330 270 L330 185 Q335 170 360 170 L500 170 Q525 172 540 190 L595 260 Q715 270 730 305 L735 370 Z', 'M352 192 L430 192 L430 255 L352 255 Z M448 192 L505 192 L555 255 L448 255 Z'],
  Coupe: ['M80 370 L88 298 Q110 280 200 270 L310 205 Q340 192 380 192 L440 195 Q470 198 500 215 L575 272 Q705 285 718 315 L720 370 Z', 'M265 268 L338 213 L438 213 L525 268 Z'],
  Convertible: ['M80 370 L85 295 Q100 275 200 272 L560 272 Q705 285 718 315 L720 370 Z', 'M455 272 L425 210 L440 207 L500 272 Z M300 272 Q305 235 335 235 Q365 235 370 272 Z'],
  Minivan: ['M75 370 L80 200 Q85 160 140 155 L470 155 Q500 158 530 180 L630 265 Q710 280 720 310 L725 370 Z', 'M110 250 L118 180 L250 180 L250 250 Z M268 180 L380 180 L380 250 L268 250 Z M398 180 L468 180 L565 250 L398 250 Z'],
};

const wheel = (x) =>
  `<circle cx="${x}" cy="370" r="62" fill="#e8ecf1"/><circle cx="${x}" cy="370" r="52" fill="#171a1f"/><circle cx="${x}" cy="370" r="28" fill="#c9ced6"/><circle cx="${x}" cy="370" r="8" fill="#555c66"/>`;

function side(car, paint) {
  const [body, glass] = BODY[car.bodyStyle] ?? BODY.Sedan;
  return `<path d="${body}" fill="${paint}" stroke="#00000030" stroke-width="3"/><path d="${glass}" fill="#a9c6de"/>${wheel(210)}${wheel(590)}`;
}

function front(car, paint) {
  return `<path d="M230 260 L280 170 Q290 155 315 155 L485 155 Q510 155 520 170 L570 260 Z" fill="${paint}"/>
  <path d="M265 250 L305 177 L495 177 L535 250 Z" fill="#a9c6de"/>
  <rect x="195" y="248" width="410" height="125" rx="34" fill="${paint}" stroke="#00000030" stroke-width="3"/>
  <rect x="325" y="290" width="150" height="45" rx="12" fill="#171a1f"/>
  <rect x="220" y="278" width="75" height="26" rx="13" fill="#fff4c2"/><rect x="505" y="278" width="75" height="26" rx="13" fill="#fff4c2"/>
  <rect x="215" y="365" width="70" height="55" rx="14" fill="#171a1f"/><rect x="515" y="365" width="70" height="55" rx="14" fill="#171a1f"/>`;
}

function interior(car) {
  const trim = { Black: '#2b2f36', Grey: '#7d838c', Brown: '#7a4a2e', Red: '#8e2b30', Beige: '#c9b190' }[car.interiorColor] ?? '#2b2f36';
  return `<path d="M40 240 Q400 160 760 240 L760 330 L40 330 Z" fill="#3a4048"/>
  <rect x="345" y="220" width="190" height="90" rx="10" fill="#8fb8d8"/>
  <circle cx="200" cy="300" r="85" fill="none" stroke="#171a1f" stroke-width="24"/><circle cx="200" cy="300" r="26" fill="#171a1f"/>
  <path d="M110 500 L135 390 Q145 360 180 360 L280 360 Q315 360 325 390 L350 500 Z" fill="${trim}"/>
  <path d="M450 500 L475 390 Q485 360 520 360 L620 360 Q655 360 665 390 L690 500 Z" fill="${trim}"/>`;
}

export function renderCarImage(car, view) {
  const paint = PAINT[car.exteriorColor] ?? '#70777f';
  const [label, art] = [['Side view', side], ['Front view', front], ['Interior', interior]][view];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="system-ui,sans-serif">
  <rect width="800" height="500" fill="#e8ecf1"/><rect y="420" width="800" height="80" fill="#d5dbe3"/>
  ${art(car, paint)}
  <text x="24" y="40" font-size="22" fill="#475569">${car.year} ${car.make} ${car.model}</text>
  <text x="776" y="480" font-size="16" text-anchor="end" fill="#64748b">${label} (illustration)</text></svg>`;
}
