import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import { getName, OFFLINE_AFTER_MS } from './drivers';

export default function FleetMap({ drivers, now }) {
  return (
    <MapContainer center={[31.9038, 35.2034]} zoom={14} className="map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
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