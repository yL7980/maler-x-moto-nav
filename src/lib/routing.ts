export type LngLat = [number, number];

export interface RouteStep {
  instruction: string;
  distance: number;
  name: string;
  maneuver: string;
}

export interface RouteResult {
  /** route line as [lng, lat] pairs */
  coordinates: LngLat[];
  distance: number; // meters
  duration: number; // seconds
  steps: RouteStep[];
}

const OSRM_BASE = 'https://router.project-osrm.org';

/**
 * Fetch a motorcycle/driving route from the public OSRM server.
 * NOTE: the public demo server is rate limited and meant for light use.
 * Swap OSRM_BASE for your own instance before going to production.
 */
export async function fetchRoute(from: LngLat, to: LngLat): Promise<RouteResult> {
  const url =
    `${OSRM_BASE}/route/v1/driving/${from[0]},${from[1]};${to[0]},${to[1]}` +
    '?overview=full&geometries=geojson&steps=true';

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Routing failed (${res.status})`);

  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(data.message || 'No route found');
  }

  const route = data.routes[0];
  const steps: RouteStep[] = (route.legs ?? []).flatMap((leg: any) =>
    (leg.steps ?? []).map((s: any) => ({
      instruction: describeStep(s),
      distance: s.distance,
      name: s.name || '',
      maneuver: s.maneuver?.type || 'continue',
    })),
  );

  return {
    coordinates: route.geometry.coordinates as LngLat[],
    distance: route.distance,
    duration: route.duration,
    steps,
  };
}

function describeStep(step: any): string {
  const type = String(step.maneuver?.type ?? 'continue').replace(/-/g, ' ');
  const modifier = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : '';
  const road = step.name ? ` onto ${step.name}` : '';
  return `${type}${modifier}${road}`;
}

export function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

export function formatDuration(seconds: number): string {
  const total = Math.round(seconds / 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
