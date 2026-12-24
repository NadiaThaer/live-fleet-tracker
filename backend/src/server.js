
import http from 'node:http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

import { parseLocation } from './validate.js';
import { saveLocation, getDrivers } from './store.js';
import { addPoint, getHistory, saveHistory } from './history.js';

// Configuration
const PORT = process.env.PORT || 3000;
const AUTH_TOKEN = process.env.AUTH_TOKEN || 'dev-token';

const MAX_PAYLOAD_BYTES = 1024;
const MAX_BUFFERED_AMOUNT = 1_000_000;

const HEARTBEAT_INTERVAL_MS = 15_000;
const HISTORY_SAVE_INTERVAL_MS = 5_000;

// WebSocket routes and their connection roles
const ROUTE_ROLES = new Map([
  ['/ws/driver', 'driver'],
  ['/ws/dashboard', 'dashboard'],
]);

// HTTP server setup
const app = express();

app.get('/drivers', (_req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.json(getDrivers());
});

const server = http.createServer(app);

// WebSocket server setup
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: MAX_PAYLOAD_BYTES,
});

const dashboards = new Set();

// Send a message only to an open connection that is not overloaded.
function send(ws, message) {
  if (
    ws.readyState !== WebSocket.OPEN ||
    ws.bufferedAmount >= MAX_BUFFERED_AMOUNT
  ) {
    return;
  }

  ws.send(JSON.stringify(message));
}

// Broadcast an event to all connected dashboards.
function broadcastToDashboards(message) {
  dashboards.forEach((ws) => send(ws, message));
}

// Route incoming WebSocket upgrade requests.
server.on('upgrade', (req, socket, head) => {
  socket.on('error', () => socket.destroy());

  let url;
  try {
    url = new URL(req.url ?? '/', 'http://localhost');
  } catch {
    socket.destroy();
    return;
  }

  const role = ROUTE_ROLES.get(url.pathname);
  if (!role) {
    socket.destroy();
    return;
  }

  if (url.searchParams.get('token') !== AUTH_TOKEN) {
    socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, role);
  });
});

// Handle new driver and dashboard connections.
wss.on('connection', (ws, role) => {
  ws.isAlive = true;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('error', (err) => {
    console.error('Socket error:', err.message);
  });

  // Dashboard connections receive the current state immediately.
  if (role === 'dashboard') {
    dashboards.add(ws);

    send(ws, {
      type: 'snapshot',
      drivers: getDrivers(),
      history: getHistory(),
    });

    ws.on('close', () => {
      dashboards.delete(ws);
    });

    return;
  }

  // Driver connections send location updates to the backend.
  ws.on('message', (raw) => {
    const { value, error } = parseLocation(raw.toString());

    if (error) {
      send(ws, { type: 'error', error });
      return;
    }

    const driver = saveLocation(value);

    if (!driver) {
      return;
    }

    addPoint(driver);

    broadcastToDashboards({
      type: 'update',
      driver,
    });
  });
});

// Detect connections that stopped responding to heartbeat checks.
const heartbeatTimer = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) {
      ws.terminate();
      return;
    }

    ws.isAlive = false;

    if (ws.readyState === WebSocket.OPEN) {
      ws.ping();
    }
  });
}, HEARTBEAT_INTERVAL_MS);

// Periodically persist location history.
const historyTimer = setInterval(
  saveHistory,
  HISTORY_SAVE_INTERVAL_MS
);

// Start the HTTP and WebSocket server.
server.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});

// Stop the server and release its resources gracefully.
let isShuttingDown = false;

function shutdown() {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log('Shutting down backend...');

  clearInterval(heartbeatTimer);
  clearInterval(historyTimer);

  saveHistory();

  wss.clients.forEach((ws) => {
    ws.terminate();
  });

  server.close(() => {
    console.log('Backend server closed.');
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
