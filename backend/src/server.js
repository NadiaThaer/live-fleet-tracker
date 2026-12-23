import http from 'node:http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { parseLocation } from './validate.js';
import { saveLocation, getDrivers } from './store.js';
import { addPoint, getHistory, saveHistory } from './history.js';
const PORT = process.env.PORT || 3000;
const app = express();

app.get('/drivers', (req, res) => {
  res.set('Access-Control-Allow-Origin', '*'); // frontend runs on another port
  res.json(getDrivers());
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
const dashboards = new Set();

const send = (ws, message) => {
  // Skip closed or badly lagging clients
  if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 1_000_000)
    ws.send(JSON.stringify(message));
};

// Separate paths for drivers and dashboards
server.on('upgrade', (req, socket, head) => {
  socket.on('error', () => socket.destroy());
  const role = { '/ws/driver': 'driver', '/ws/dashboard': 'dashboard' }[req.url];
  if (!role) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, role));
});

wss.on('connection', (ws, role) => {
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  ws.on('error', (err) => console.error('Socket error:', err.message));

  if (role === 'dashboard') {
    dashboards.add(ws);
    send(ws, { type: 'snapshot', drivers: getDrivers(), history: getHistory() });
    ws.on('close', () => dashboards.delete(ws));
    return;
  }

  ws.on('message', (raw) => {
    const { value, error } = parseLocation(raw.toString());
    if (error) return send(ws, { type: 'error', error });

    const driver = saveLocation(value);
if (driver) {
  addPoint(driver);   // new: save the point for the trail
  dashboards.forEach((d) => send(d, { type: 'update', driver }));
}
  });
});

// Remove connections that died without closing (e.g. lost network)
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 15_000);

setInterval(saveHistory, 5000);   // missing line 1: save every 5 seconds

server.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

// Lets Docker stop the container cleanly
const shutdown = () => {
  saveHistory();                  // missing line 2: save before stopping
  clearInterval(heartbeat);
  wss.clients.forEach((ws) => ws.terminate());
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);