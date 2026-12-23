import { useEffect, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { useDriversSocket } from './useDriversSocket';
import FleetMap from './FleetMap';

export default function App() {
  const { drivers, connected } = useDriversSocket();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {!connected && <div className="banner">Connection lost. Reconnecting…</div>}
      <FleetMap drivers={drivers} now={now} />
    </>
  );
}