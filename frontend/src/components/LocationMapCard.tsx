import { MapPin, Navigation, Compass } from 'lucide-react';

interface LocationMarker {
  id: number;
  title: string;
  district: string;
  state: string;
  lat?: number | null;
  lng?: number | null;
  budgetMinInr?: number;
}

export function LocationMapCard({
  district,
  state,
  city,
  pincode,
  lat,
  lng,
  markers = [],
}: {
  district?: string;
  state?: string;
  city?: string;
  pincode?: string;
  lat?: number | null;
  lng?: number | null;
  markers?: LocationMarker[];
}) {
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const query = encodeURIComponent([city, district, state, 'India'].filter(Boolean).join(', '));

  if (mapsApiKey) {
    const embedSrc =
      lat && lng
        ? `https://www.google.com/maps/embed/v1/place?key=${mapsApiKey}&q=${lat},${lng}&zoom=11`
        : `https://www.google.com/maps/embed/v1/place?key=${mapsApiKey}&q=${query}&zoom=10`;

    return (
      <div className="overflow-hidden rounded-xl border border-[#EFE7D6] bg-white">
        <iframe
          title="Gig Location Map"
          src={embedSrc}
          className="h-64 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#EFE7D6] bg-gradient-to-br from-[#F9F5EB] to-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EA580C]/10 text-[#EA580C]">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#17211C]">
              {city ? `${city}, ` : ''}
              {district || 'India Regional Grid'}
              {state ? `, ${state}` : ''}
            </p>
            <p className="text-xs text-[#4A5A52]">
              {pincode ? `PIN: ${pincode} · ` : ''}
              {lat && lng ? `Coordinates: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E` : 'Hyperlocal District Zone'}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-[#E7D7B9] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
          Location Card
        </span>
      </div>

      {markers.length > 0 && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {markers.slice(0, 4).map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-lg border border-[#EFE7D6] bg-white px-3 py-2 text-xs"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-[#17211C] truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                <span className="truncate">{m.district}: {m.title}</span>
              </span>
              {m.budgetMinInr && <span className="ml-2 font-bold text-[#EA580C]">₹{m.budgetMinInr}</span>}
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#4A5A52]">
        <span>Google Maps embed activates automatically when VITE_GOOGLE_MAPS_API_KEY is set.</span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${query}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
        >
          <Navigation className="h-3 w-3" /> Open Maps
        </a>
      </div>
    </div>
  );
}
