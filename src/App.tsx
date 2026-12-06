import { useCallback, useEffect, useRef, useState } from 'react';
import MapView from './components/MapView';
import { fetchRoute, formatDistance, formatDuration, type LngLat, type RouteResult } from './lib/routing';
import { searchPlace, type Place } from './lib/geocode';

export default function App() {
  const [position, setPosition] = useState<LngLat | null>(null);
  const [speedKmh, setSpeedKmh] = useState<number>(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [destination, setDestination] = useState<LngLat | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [night, setNight] = useState(true);
  const [follow, setFollow] = useState(true);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const watchId = useRef<number | null>(null);

  // live geolocation
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setStatus('Geolocation is not available in this browser.');
      return;
    }
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition([pos.coords.longitude, pos.coords.latitude]);
        setSpeedKmh(Math.max(0, Math.round((pos.coords.speed ?? 0) * 3.6)));
      },
      (err) => setStatus(`Location error: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
    );
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, []);

  const planRoute = useCallback(
    async (to: LngLat) => {
      if (!position) {
        setStatus('Waiting for your GPS fix before routing.');
        return;
      }
      setLoading(true);
      setStatus('Calculating route…');
      try {
        const r = await fetchRoute(position, to);
        setRoute(r);
        setStatus('');
      } catch (e) {
        setStatus(e instanceof Error ? e.message : 'Routing failed');
      } finally {
        setLoading(false);
      }
    },
    [position],
  );

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setStatus('Searching…');
    try {
      const places = await searchPlace(query.trim());
      setResults(places);
      setStatus(places.length ? '' : 'No place found. Try a more specific name.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  async function pick(place: Place) {
    setResults([]);
    setQuery(place.label.split(',')[0]);
    setDestination(place.center);
    await planRoute(place.center);
  }

  function clearRoute() {
    setRoute(null);
    setDestination(null);
    setResults([]);
    setStatus('');
  }

  return (
    <div className={`app ${night ? 'night' : 'day'}`}>
      <MapView position={position} destination={destination} route={route?.coordinates ?? null} night={night} follow={follow} />

      <form className="search" onSubmit={onSearch}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Where to? e.g. KLCC"
          inputMode="search"
        />
        <button type="submit" aria-label="Search">
          Go
        </button>
      </form>

      {results.length > 0 && (
        <ul className="results">
          {results.map((p, i) => (
            <li key={i}>
              <button onClick={() => pick(p)}>{p.label}</button>
            </li>
          ))}
        </ul>
      )}

      <div className="speed">
        <span className="speed-value">{speedKmh}</span>
        <span className="speed-unit">km/h</span>
      </div>

      <div className="fabs">
        <button className={follow ? 'on' : ''} onClick={() => setFollow((f) => !f)}>
          {follow ? 'Follow' : 'Free'}
        </button>
        <button onClick={() => setNight((n) => !n)}>{night ? 'Night' : 'Day'}</button>
      </div>

      {status && <div className="status">{status}</div>}

      {route && (
        <div className="sheet">
          <div className="sheet-head">
            <div>
              <strong>{formatDistance(route.distance)}</strong>
              <span> · {formatDuration(route.duration)}</span>
            </div>
            <button className="ghost" onClick={clearRoute}>
              Clear
            </button>
          </div>
          <ol className="steps">
            {route.steps.slice(0, 6).map((s, i) => (
              <li key={i}>
                <span className="step-text">{s.instruction}</span>
                <span className="step-dist">{formatDistance(s.distance)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {loading && <div className="loading">…</div>}
    </div>
  );
}
