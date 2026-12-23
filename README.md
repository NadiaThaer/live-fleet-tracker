# Live Fleet Tracker

Five simulated drivers send GPS locations over WebSocket, and a web dashboard shows them moving live on a map.

## How to start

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

- To stop: press `Ctrl+C`, then run `docker compose down`.
- Trail history is kept after stopping. To delete it: `docker compose down -v`
- driver-5 (Ashraf) stops sending after 10 updates **on purpose**, to show offline detection. To bring him back: `docker compose restart simulator`

## How it works

Simulator → (WebSocket) → Backend → (WebSocket) → Dashboard

- `backend/`: receives, validates, stores and broadcasts locations
- `simulator/`: moves 5 fake drivers, each sending every 2-3 seconds
- `frontend/`: live map, driver list and trails

## Bonus features

- Reconnect logic for drivers and the dashboard
- Saved location history (last 100 points per driver) with a trail on the map

## Edge cases handled

| Case | Solution |
|---|---|
| Invalid JSON or values | Rejected with an error message |
| Very large message | Limited to 1 KB |
| Old or duplicate update | Ignored, so markers don't jump back |
| Driver stops sending | Shown offline after 10 seconds |
| Wrong driver clock | "Last seen" uses the server's time |
| Dead connection | Removed by a ping/pong check |
| Slow dashboard | Updates are skipped while its buffer is full |
| Connection drops | Reconnects with increasing delay |
| Dashboard opened late | Receives a snapshot of all drivers |
| Backend restarts | Saved trails are reloaded from a Docker volume |
| Unknown WebSocket path | Connection closed |

## How I approached this task

- **Requirements first:** I built the required features before the bonuses.
- **Small steps:** backend, simulator, Docker, then dashboard, checking as I went.
- **Expect failures:** connections drop and data can be wrong.
- **Keep it simple:** I chose tools that are clear and widely used.
- **Ask why:** when something was new to me, such as Docker, I asked why it was needed.
- **AI assistance:** I used an AI assistant for guidance and code, and tested the app as I built it.

## Why I chose these technologies

As a fresh graduate, I chose well-documented tools that I could learn and explain.

- **Node.js:** JavaScript across the whole project
- **Express:** a simple REST endpoint
- **ws:** a small WebSocket library
- **React + Vite:** reusable components and fast setup
- **Leaflet + OpenStreetMap:** a free map with no API key
- **Nginx:** serves the built frontend
- **Docker Compose:** runs everything with one command

## With more time

- Token authentication for WebSocket connections
- Redis for driver locations and history
- Automated tests
- TypeScript
- Offline status that doesn't depend on the browser's clock
- Driver names from the backend
- Road-following routes in the simulator