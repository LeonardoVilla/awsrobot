import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { api } from '../api.js';

// Mapa MapLibre com tiles raster do OpenStreetMap.
const style = {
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

export default function MapPage() {
  const ref = useRef(null);

  useEffect(() => {
    const map = new maplibregl.Map({ container: ref.current, style, center: [-56.097, -15.601], zoom: 13 });
    map.addControl(new maplibregl.NavigationControl());
    api.places().then((geo) =>
      geo.features.forEach((f) =>
        new maplibregl.Marker().setLngLat(f.geometry.coordinates)
          .setPopup(new maplibregl.Popup().setText(f.properties.name)).addTo(map),
      ),
    );
    return () => map.remove();
  }, []);

  return (
    <section>
      <h2>Laboratórios no mapa</h2>
      <div ref={ref} className="map" />
    </section>
  );
}
