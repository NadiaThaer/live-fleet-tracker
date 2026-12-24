import { useEffect, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { useDriversSocket } from './useDriversSocket';
import FleetMap from './FleetMap';
import DriverList from './DriverList';

export default function App() {
  const { drivers, trails, connected } = useDriversSocket();
  const [now, setNow] = useState(Date.now());
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Clicking the same driver again goes back to the whole fleet
  const select = (id) => setSelectedId((current) => (current === id ? null : id));
  const props = { drivers, now, selectedId, onSelect: select };

  return (
    <div className="layout">
      {!connected && <div className="banner" role="alert">Connection lost. Reconnecting…</div>}
      <DriverList {...props} connected={connected} onShowAll={() => setSelectedId(null)} />
      <main className="content">
        <FleetMap {...props} trails={trails} />
      </main>
    </div>
  );
}