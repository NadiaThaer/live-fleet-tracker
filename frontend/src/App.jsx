import { useEffect, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { useDriversSocket } from './useDriversSocket';
import FleetMap from './FleetMap';
import DriverList from './DriverList';

export default function App() {
const { drivers, trails, connected } = useDriversSocket();  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

   return (
    <div className="layout">
      {!connected && <div className="banner">Connection lost. Reconnecting…</div>}
      <DriverList drivers={drivers} now={now} />
      <main className="content">
        <FleetMap drivers={drivers} trails={trails} now={now} />
      </main>
    </div>
  );
}