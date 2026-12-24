import { getName, OFFLINE_AFTER_MS } from './drivers';

function timeAgo(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 3) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.floor(seconds / 60)}m ago`;
}

export default function DriverList({ drivers, now, connected, selectedId, onSelect, onShowAll }) {
  // Stable order, so rows don't jump around
  const sorted = [...drivers].sort((a, b) =>
    a.driverId.localeCompare(b.driverId, undefined, { numeric: true })
  );
  const isOnline = (d) => now - d.lastSeen <= OFFLINE_AFTER_MS;

  return (
    <aside className="sidebar">
      <header>
        <h1>Live Fleet Tracker</h1>
        <p className="status">
          <span className={connected ? 'dot live' : 'dot'} />
          {drivers.filter(isOnline).length} of {drivers.length} drivers online
        </p>
      </header>

      {sorted.length === 0 && <p className="hint">Waiting for drivers…</p>}

      <ul>
        {sorted.map((d) => {
          const online = isOnline(d);
          const selected = d.driverId === selectedId;
          return (
            <li key={d.driverId}>
              <button
                className={`driver ${online ? 'on' : 'off'} ${selected ? 'selected' : ''}`}
                aria-pressed={selected}
                onClick={() => onSelect(d.driverId)}
              >
                <span className="avatar">{getName(d.driverId).charAt(0)}</span>
                <span className="info">
                  <strong>{getName(d.driverId)}</strong>
                  <small>{online ? 'Online' : 'Offline'}, seen {timeAgo(now - d.lastSeen)}</small>
                  {selected && <small>{d.driverId}: {d.lat.toFixed(5)}, {d.lng.toFixed(5)}</small>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {selectedId ? (
        <button className="show-all" onClick={onShowAll}>Show all drivers</button>
      ) : (
        <p className="hint">Select a driver to follow them on the map.</p>
      )}
    </aside>
  );
}