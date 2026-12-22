const OFFLINE_AFTER_MS = 10_000;
const MAX_DRIVERS = 1000; // protects memory
const drivers = new Map();

export function saveLocation(location) {
  const previous = drivers.get(location.driverId);
  // Ignore duplicate or late messages, so a marker never jumps back
  if (previous && location.timestamp <= previous.timestamp) return null;
  if (!previous && drivers.size >= MAX_DRIVERS) return null;

  const driver = { ...location, lastSeen: Date.now() };
  drivers.set(driver.driverId, driver);
  return { ...driver, online: true };
}

export function getDrivers() {
  const now = Date.now();
  return [...drivers.values()].map((d) => ({
    ...d,
    online: now - d.lastSeen <= OFFLINE_AFTER_MS,
  }));
}