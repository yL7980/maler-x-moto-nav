import { useEffect, useRef } from 'react';
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import type { LngLat } from '../lib/routing';

const LIGHT_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

const DARK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    carto: {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors © CARTO',
    },
  },
  layers: [{ id: 'carto', type: 'raster', source: 'carto' }],
};

interface Props {
  position: LngLat | null;
  destination: LngLat | null;
  route: LngLat[] | null;
  night: boolean;
  follow: boolean;
}

export default function MapView({ position, destination, route, night, follow }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const meRef = useRef<maplibregl.Marker | null>(null);
  const destRef = useRef<maplibregl.Marker | null>(null);
  const routeReady = useRef(false);

  // init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: LIGHT_STYLE,
      center: [101.6067, 3.1073], // Petaling Jaya
      zoom: 13,
      attributionControl: { compact: true },
    });

    map.on('load', () => {
      map.addSource('route', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } },
      });
      map.addLayer({
        id: 'route-casing',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#000000', 'line-width': 12, 'line-opacity': 0.35 },
      });
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ff7a1a', 'line-width': 7 },
      });
      routeReady.current = true;
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      routeReady.current = false;
    };
  }, []);

  // day / night basemap
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.isStyleLoaded()) {
      routeReady.current = false;
      map.setStyle(night ? DARK_STYLE : LIGHT_STYLE);
      // re-add route layers after style swap
      map.once('styledata', () => {
        if (!map.getSource('route')) {
          map.addSource('route', {
            type: 'geojson',
            data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } },
          });
          map.addLayer({
            id: 'route-casing',
            type: 'line',
            source: 'route',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#000000', 'line-width': 12, 'line-opacity': 0.35 },
          });
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#ff7a1a', 'line-width': 7 },
          });
        }
        routeReady.current = true;
      });
    }
  }, [night]);

  // current position marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !position) return;

    if (!meRef.current) {
      const el = document.createElement('div');
      el.className = 'me-dot';
      meRef.current = new maplibregl.Marker({ element: el }).setLngLat(position).addTo(map);
    } else {
      meRef.current.setLngLat(position);
    }

    if (follow) map.easeTo({ center: position, duration: 600 });
  }, [position, follow]);

  // destination marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!destination) {
      destRef.current?.remove();
      destRef.current = null;
      return;
    }
    if (!destRef.current) {
      destRef.current = new maplibregl.Marker({ color: '#22c55e' }).setLngLat(destination).addTo(map);
    } else {
      destRef.current.setLngLat(destination);
    }
  }, [destination]);

  // route line
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource('route') as maplibregl.GeoJSONSource | undefined;
      if (!src) return;
      src.setData({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: route ?? [] },
      });
      if (route && route.length > 1) {
        const lngs = route.map((c) => c[0]);
        const lats = route.map((c) => c[1]);
        map.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding: { top: 120, bottom: 260, left: 60, right: 60 }, duration: 800 },
        );
      }
    };
    if (routeReady.current) apply();
    else map.once('idle', apply);
  }, [route]);

  return <div ref={containerRef} className="map" />;
}
