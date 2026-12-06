import type { LngLat } from './routing';

export interface Place {
  label: string;
  center: LngLat;
}

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

/** Forward geocode a free-text query with Nominatim. */
export async function searchPlace(query: string): Promise<Place[]> {
  const url = `${NOMINATIM}?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);

  const data = await res.json();
  return (data as any[]).map((item) => ({
    label: item.display_name as string,
    center: [Number(item.lon), Number(item.lat)] as LngLat,
  }));
}

/** Reverse geocode a coordinate into a human readable label. */
export async function reverseGeocode(center: LngLat): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lon=${center[0]}&lat=${center[1]}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return '';
  const data = await res.json();
  return (data.display_name as string) ?? '';
}
