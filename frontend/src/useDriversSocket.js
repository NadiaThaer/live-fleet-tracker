import { useEffect, useState } from 'react';

const URL = `ws://${window.location.hostname}:3000/ws/dashboard`;
const byId = (list) => Object.fromEntries(list.map((d) => [d.driverId, d]));

export function useDriversSocket() {
  const [drivers, setDrivers] = useState({});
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
        // Merge, so known drivers stay visible after a backend restart
        if (msg.type === 'snapshot') setDrivers((prev) => ({ ...prev, ...byId(msg.drivers) }));
        if (msg.type === 'update') setDrivers((prev) => ({ ...prev, ...byId([msg.driver]) }));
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

  return { drivers: Object.values(drivers), connected };
}