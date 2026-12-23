import { getName, OFFLINE_AFTER_MS } from './drivers';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Polyline } from 'react-leaflet';
export default function FleetMap({ drivers, trails, now }) {  return (
    <MapContainer center={[31.9038, 35.2034]} zoom={14} className="map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      {drivers.map((d) => (
  <Polyline
    key={`trail-${d.driverId}`}
    positions={trails[d.driverId] ?? []}
    pathOptions={{ color: '#2563eb', weight: 3, opacity: 0.6 }}
  />
))}
      {drivers.map((d) => {
        const online = now - d.lastSeen <= OFFLINE_AFTER_MS;
        return (
          <CircleMarker
            key={d.driverId}
            center={[d.lat, d.lng]}
            radius={10}
            pathOptions={{ color: '#fff', fillColor: online ? '#16a34a' : '#9ca3af', fillOpacity: 1 }}
          >
            <Tooltip permanent direction="top">{getName(d.driverId)}</Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}