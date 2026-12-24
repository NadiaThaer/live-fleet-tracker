import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Tooltip, Polyline, useMap } from 'react-leaflet';
import { getName, OFFLINE_AFTER_MS } from './drivers';

const icons = new Map(); // reused, so the pulse animation doesn't restart

function iconFor(initial, online, selected) {
  const className = `pin ${online ? 'on' : 'off'} ${selected ? 'selected' : ''}`;
  const key = initial + className;
  if (!icons.has(key)) {
    icons.set(key, L.divIcon({ className, html: `<span>${initial}</span>`, iconSize: [34, 34] }));
  }
  return icons.get(key);
}

// Don't draw a line across a jump (for example after a simulator restart)
function splitJumps(points = []) {
  const parts = [[]];
  points.forEach((p, i) => {
    const prev = points[i - 1];
    if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.003) parts.push([]);
    parts.at(-1).push(p);
  });
  return parts;
}

// Follow the selected driver, or fit the whole fleet
function Camera({ drivers, selectedId }) {
  const map = useMap();
  const target = drivers.find((d) => d.driverId === selectedId);
  const hasDrivers = drivers.length > 0;

  useEffect(() => {
    if (target) map.setView([target.lat, target.lng], Math.max(map.getZoom(), 15));
  }, [map, target?.lat, target?.lng, selectedId]);

  useEffect(() => {
    if (!selectedId && hasDrivers) {
      map.fitBounds(drivers.map((d) => [d.lat, d.lng]), { padding: [60, 60], maxZoom: 15 });
    }
  }, [map, selectedId, hasDrivers]);

  return null;
}

export default function FleetMap({ drivers, trails, now, selectedId, onSelect }) {
  return (
    <MapContainer center={[31.9038, 35.2034]} zoom={14} className="map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <Camera drivers={drivers} selectedId={selectedId} />
      {drivers.map((d) => {
        const selected = d.driverId === selectedId;
        return (
          <Polyline
            key={d.driverId}
            positions={splitJumps(trails[d.driverId])}
            pathOptions={{
              color: '#2457d6',
              weight: selected ? 5 : 3,
              opacity: selected ? 0.9 : selectedId ? 0.15 : 0.4,
            }}
          />
        );
      })}
      {drivers.map((d) => (
        <Marker
          key={d.driverId}
          position={[d.lat, d.lng]}
          icon={iconFor(
            getName(d.driverId).charAt(0).replace(/[<>&"']/g, '?'),
            now - d.lastSeen <= OFFLINE_AFTER_MS,
            d.driverId === selectedId
          )}
          zIndexOffset={d.driverId === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(d.driverId) }}
        >
          <Tooltip direction="top" offset={[0, -18]}>{getName(d.driverId)}</Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}