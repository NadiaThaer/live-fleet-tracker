import { useEffect, useState } from 'react';

const TOKEN = import.meta.env.VITE_AUTH_TOKEN || 'dev-token';
const URL = `ws://${window.location.hostname}:3000/ws/dashboard?token=${encodeURIComponent(TOKEN)}`;
const MAX_POINTS = 100; // same limit as the backend
const byId = (list) => Object.fromEntries(list.map((d) => [d.driverId, d]));

export function useDriversSocket() {
  const [drivers, setDrivers] = useState({});
  const [trails, setTrails] = useState({});
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let ws, retryTimer;
    let delay = 1000;
    let stopped = false;

    function connect() {
      ws = new WebSocket(URL);
      ws.onopen = () => {
        delay = 1000;
        setConnected(true);
      };
      ws.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return; // ignore bad messages
        }
        if (msg.type === 'snapshot') {
          // Merge, so known drivers stay visible after a backend restart
          setDrivers((prev) => ({ ...prev, ...byId(msg.drivers) }));
          setTrails((prev) => ({ ...prev, ...msg.history }));
        }
        if (msg.type === 'update') {
          const { driverId, lat, lng } = msg.driver;
          setDrivers((prev) => ({ ...prev, [driverId]: msg.driver }));
          setTrails((prev) => ({
            ...prev,
            [driverId]: [...(prev[driverId] ?? []), [lat, lng]].slice(-MAX_POINTS),
          }));
        }
      };
      ws.onclose = () => {
        if (stopped) return;
        setConnected(false);
        retryTimer = setTimeout(connect, delay);
        delay = Math.min(delay * 2, 10_000);
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      ws.close();
    };
  }, []);

  return { drivers: Object.values(drivers), trails, connected };
}