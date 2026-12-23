import { getName, OFFLINE_AFTER_MS } from './drivers';

function timeAgo(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 3) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.floor(seconds / 60)}m ago`;
}

export default function DriverList({ drivers, now }) {
  // Keep a stable order, so rows don't jump around
  const sorted = [...drivers].sort((a, b) =>
    a.driverId.localeCompare(b.driverId, undefined, { numeric: true })
  );
  const onlineCount = drivers.filter((d) => now - d.lastSeen <= OFFLINE_AFTER_MS).length;

  return (
    <aside className="sidebar">
      <h1>Live Fleet Tracker</h1>
      <p className="muted">{onlineCount} of {drivers.length} online</p>

      {sorted.length === 0 && <p className="muted">Waiting for drivers…</p>}

      <ul>
        {sorted.map((d) => {
          const online = now - d.lastSeen <= OFFLINE_AFTER_MS;
          return (
            <li key={d.driverId} className={online ? '' : 'offline'}>
              <div className="row">
                <strong>{getName(d.driverId)}</strong>
                <span className={online ? 'badge on' : 'badge'}>
                  {online ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="muted">{d.driverId} · Last seen {timeAgo(now - d.lastSeen)}</div>
              <div className="muted">{d.lat.toFixed(5)}, {d.lng.toFixed(5)}</div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}