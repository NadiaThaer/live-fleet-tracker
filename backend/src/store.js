const OFFLINE_AFTER_MS = 10_000;
/**
the update interval is 2–3 seconds.
  So 10 seconds gives approximately:
- 3–5 expected update intervals.
- Reasonably fast offline detection.
 */
const MAX_DRIVERS = 1000; 
//creat An Map : Key :driverId , value letest location and information
const drivers = new Map();

export function saveLocation(location) {
  const previous = drivers.get(location.driverId);
  /*preventing an old, delayed message
   from moving the marker backward on the map*/
  if (previous && location.timestamp <= previous.timestamp) return null;
  if (!previous && drivers.size >= MAX_DRIVERS) return null;

  const driver = { ...location, lastSeen: Date.now() };
  drivers.set(driver.driverId, driver);
  return { ...driver, online: true };
}

/*
  this function to return :
  All driver with thier latest location and status
 */
export function getDrivers() {
  //get the current time
  const now = Date.now();
  return [...drivers.values()].map((d) => ({
    ...d,
    online: now - d.lastSeen <= OFFLINE_AFTER_MS,
  }));
}