
/*
 * Validates incoming driver location data:
 *
 * 1. Message format:
 *    - Must be valid JSON.
 *    - Must be a JSON object, not null or an array.
 *
 * 2. Driver ID:
 *    - Must be a string.
 *    - Must not be empty or contain only whitespace.
 *    - Must not exceed 50 characters after trimming.
 *
 * 3. Latitude:
 *    - Must be a finite number between -90 and 90.
 *
 * 4. Longitude:
 *    - Must be a finite number between -180 and 180.
 *
 * 5. Timestamp:
 *    - Must be a positive, finite number in milliseconds.
 *    - Must not be more than 60 seconds ahead of server time.
 *
 * Invalid messages are rejected before reaching the storage logic.
 */

// Check whether a number is finite and within the allowed range.
function inRange(value, limit) {
  return Number.isFinite(value) && Math.abs(value) <= limit;
}

export function parseLocation(raw) {

  // Step 1: Parse the incoming WebSocket message.
  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    return { error: 'Invalid JSON' };
  }

  // Step 2: Ensure the message is a JSON object.
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { error: 'Invalid message format' };
  }

  // Step 3: Extract the required fields.
  const { driverId, lat, lng, timestamp } = data;

  // Step 4: Validate and normalize the driver ID.
  if (typeof driverId !== 'string') {
    return { error: 'Invalid driverId' };
  }

  const cleanDriverId = driverId.trim();

  if (!cleanDriverId || cleanDriverId.length > 50) {
    return { error: 'Invalid driverId' };
  }

  // Step 5: Validate latitude.
  if (!inRange(lat, 90)) {
    return { error: 'Invalid lat' };
  }

  // Step 6: Validate longitude.
  if (!inRange(lng, 180)) {
    return { error: 'Invalid lng' };
  }

  // Step 7: Validate timestamp.
  const now = Date.now();
  const MAX_FUTURE_TIME = 60_000;

  if (
    !Number.isSafeInteger(timestamp) ||
    timestamp <= 0 ||
    timestamp > now + MAX_FUTURE_TIME
  ) {
    return { error: 'Invalid timestamp' };
  }

  // Step 8: Return validated and normalized location data.
  return {
    value: {
      driverId: cleanDriverId,
      lat,
      lng,
      timestamp,
    },
  };
}
