# Live Fleet Tracker

Five simulated drivers send GPS locations over WebSocket, and a web dashboard shows them moving live on a map.

## 1. How to start

You only need Docker Desktop (running) and Git.

```bash
git clone https://github.com/NadiaThaer/live-fleet-tracker.git
cd live-fleet-tracker
docker compose up --build
```

| What | Address |
|---|---|
| Dashboard | http://localhost:8080 |
| Drivers snapshot | http://localhost:3000/drivers |

To stop, press `Ctrl+C`, then run `docker compose down`.

**Note:** driver-5 (Ashraf) stops sending after 10 updates on purpose, to show offline detection. To bring him back: `docker compose restart simulator`

## How it works

Simulator → (WebSocket) → Backend → (WebSocket) → Dashboard

- `backend/`: receives, validates, stores and broadcasts locations
- `simulator/`: moves 5 fake drivers, sending every 2-3 seconds
- `frontend/`: map and driver list

## 2. Edge cases handled

| Case | Solution |
|---|---|
| Invalid JSON or values | Rejected with an error message |
| Very large message | Limited to 1 KB |
| Old or duplicate update | Ignored, so markers don't jump back |
| Driver stops sending | Shown offline after 10 seconds |
| Wrong driver clock | "Last seen" uses the server's time |
| Dead connection | Removed by a ping/pong check |
| Slow dashboard | Updates are skipped while its buffer is full |
| Connection drops | Drivers and dashboard reconnect with increasing delay |
| Dashboard opened late | Receives a snapshot of all drivers |
| Unknown WebSocket path | Connection closed |

## 3. Why I chose these technologies

I am a fresh graduate, so I chose tools that are widely used, well documented and simple enough for me to understand and explain.

- **Node.js:** one language, JavaScript, for the backend, simulator and frontend
- **Express:** a simple way to build the REST endpoint
- **ws:** a small WebSocket library that shows clearly how messages flow
- **React:** reusable components that update when driver data changes
- **Vite:** fast setup and builds
- **Leaflet + OpenStreetMap:** a free map with no API key
- **Nginx:** serves the built frontend
- **Docker Compose:** runs everything with one command

## With more time

- Token authentication for WebSocket connections
- Driver trails and location history
- Redis, so data survives a backend restart
- Automated tests
- TypeScript
- Calculate offline status without depending on the browser's clock
- Driver names from the backend instead of the frontend