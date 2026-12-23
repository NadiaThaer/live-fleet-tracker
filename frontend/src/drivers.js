const NAMES = {
  'driver-1': 'Ahmed',
  'driver-2': 'Omar',
  'driver-3': 'Mohammed',
  'driver-4': 'Yousef',
  'driver-5': 'Ashraf',
};

export const getName = (id) => NAMES[id] ?? id; // unknown drivers show their ID
export const OFFLINE_AFTER_MS = 10_000;