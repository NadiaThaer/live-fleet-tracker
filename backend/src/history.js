import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const FILE = process.env.HISTORY_FILE || 'data/history.json';
const MAX_POINTS = 100; // stops history growing forever
const history = new Map();
let changed = false;

try {
  mkdirSync(dirname(FILE), { recursive: true });
  const saved = JSON.parse(readFileSync(FILE, 'utf8'));
  for (const [id, points] of Object.entries(saved)) {
    if (Array.isArray(points)) history.set(id, points.slice(-MAX_POINTS));
  }
} catch (err) {
  // No file on the first run is normal. A damaged file must not crash the server.
  if (err.code !== 'ENOENT') console.error('Could not load history:', err.message);
}

export function addPoint({ driverId, lat, lng }) {
  const points = history.get(driverId) ?? [];
  points.push([lat, lng]);
  history.set(driverId, points.slice(-MAX_POINTS));
  changed = true;
}

export const getHistory = () => Object.fromEntries(history);

export function saveHistory() {
  if (!changed) return;
  try {
    // Write a temporary file first, so a crash can't leave a half-written one
    writeFileSync(`${FILE}.tmp`, JSON.stringify(getHistory()));
    renameSync(`${FILE}.tmp`, FILE);
    changed = false;
  } catch (err) {
    console.error('Could not save history:', err.message);
  }
}