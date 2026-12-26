import { useState } from 'react';

const FALLBACK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#e2e8f0"/><text x="400" y="260" font-size="32" text-anchor="middle" fill="#64748b" font-family="sans-serif">No photo</text></svg>')}`;

export default function CarImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(null);
  return (
    <img
      src={!src || failed === src ? FALLBACK : src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(src)}
      className={`object-cover ${className}`}
    />
  );
}
