const inRange = (n, limit) => Number.isFinite(n) && Math.abs(n) <= limit;

export function parseLocation(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return { error: 'Invalid JSON' };
  }

  const { driverId, lat, lng, timestamp } = data ?? {};

  if (typeof driverId !== 'string' || !driverId.trim() || driverId.length > 50)
    return { error: 'Invalid driverId' };
  if (!inRange(lat, 90)) return { error: 'Invalid lat' };
  if (!inRange(lng, 180)) return { error: 'Invalid lng' };
  // Milliseconds. A far-future time would block all later updates.
  if (!Number.isFinite(timestamp) || timestamp <= 0 || timestamp > Date.now() + 60_000)
    return { error: 'Invalid timestamp' };

  return { value: { driverId: driverId.trim(), lat, lng, timestamp } };
}