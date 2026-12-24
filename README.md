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
- Trail history is kept after stopping. To delete it: `docker compose down -v`.
- Driver-5 (Ashraf) stops sending after 10 updates **on purpose**, to demonstrate offline detection. To bring him back: `docker compose restart simulator`.

### Authentication

Drivers and dashboards must send a token to open a WebSocket connection (`?token=...`). The demo default is `dev-token`, so no setup is needed.

To use your own (PowerShell):

```powershell
$env:AUTH_TOKEN="my-secret"
docker compose up --build
```

This is basic protection: the token is visible in the browser, and `GET /drivers` is not protected.

## How it works

**Simulator → (WebSocket) → Backend → (WebSocket) → Dashboard**

![Architecture diagram](docs/architecture.png)

- `backend/`: receives, validates, stores and broadcasts locations.
- `simulator/`: moves 5 fake drivers, each sending updates every 2–3 seconds.
- `frontend/`: displays the live map, driver list and location trails.

## Design Decisions & Trade-offs

### Driver simulator instead of browser GPS

The simulator moves five drivers from fixed starting points in gradually changing random directions.

- It meets the requirement for multiple fake drivers.
- It allows testing without devices or GPS permissions.
- It keeps the drivers independent of the dashboard.

### `ws` instead of Socket.IO

Socket.IO adds features such as rooms and built-in reconnection. I chose `ws` because it is lightweight, gives me direct control over messages and reconnection, and helped me understand how WebSocket works.

## Bonus Features

- Reconnection logic for drivers and the dashboard.
- Saved location history (last 100 points per driver) with a trail on the map.
- Basic token authentication on WebSocket connections.

## Edge Cases Handled

| Case | Solution |
|---|---|
| Missing or wrong token | Connection rejected with 401 |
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

## Manual Testing

The application was manually tested throughout development to verify its core functionality and behavior under different scenarios.

Testing covered:

- WebSocket connections and real-time communication.
- Driver authentication and invalid tokens.
- Location updates and input validation.
- Multiple simulated drivers.
- Live dashboard updates.
- Driver offline detection.
- Reconnection behavior.
- Location history and persistence.
- Docker services and communication between containers.

Automated testing is planned as a future improvement.

## How I Approached This Task

- **Requirements first:** I built the required features before the bonuses.
- **Small steps:** Backend, simulator, Docker, then dashboard, checking as I went.
- **Expect failures:** Connections can drop and data can be invalid.
- **Keep it simple:** I chose tools that are clear and widely used.
- **Ask why:** When something was new to me, such as Docker, I focused on understanding why it was needed.
- **AI assistance:** I used an AI assistant for guidance and code, and tested the application as I built it.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime and simulator |
| Express | REST API |
| `ws` | WebSocket communication |
| React + Vite | Frontend dashboard |
| Leaflet + OpenStreetMap | Interactive map |
| Nginx | Serves the built frontend |
| Docker Compose | Runs the application services |

## With More Time

**Security and data**
- Per-driver login with expiring tokens, instead of one shared token.
- Redis for driver locations and history.
- Driver names managed by the backend.

**Quality**
- Automated tests.
- TypeScript.
- Load testing with more simulated drivers, measuring resource usage and message throughput.

**Tracking and dashboard**
- Online/offline status decided only by the server, independent of browser time.
- Road-following routes in the simulator.
- More detailed trails, with visible location points.

## Future Vision

[FleetPulse design concept](https://www.figma.com/make/wE0pmN1uh7xGbXkWnynBcw/Fleet-Tracking-Dashboard): how I imagine this project could grow. It is a concept and is not implemented yet.