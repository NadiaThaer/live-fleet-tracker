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

## How it works

**Simulator → (WebSocket) → Backend → (WebSocket) → Dashboard**

![Architecture diagram](docs/architecture.png)
- `backend/`: receives, validates, stores and broadcasts locations
- `simulator/`: moves 5 fake drivers, each sending every 2-3 seconds
- `frontend/`: live map, driver list and trails

## Design Decisions & Trade-offs

I considered different approaches for implementing the real-time tracking system and chose the ones that best matched the task requirements.

### 1. Driver Simulator vs. Browser GPS

**Chosen: Separate Driver Simulator**

The task required 3–5 fake drivers sending location updates every 2–3 seconds.

I used a separate simulator that generates predictable GPS coordinates for five drivers and sends them to the backend.

**Alternative: Browser Geolocation API**

I could have used `navigator.geolocation` to collect real GPS coordinates from a driver's browser. However, this would require location permissions and multiple devices or simulated browser locations to test several drivers.

**Why I chose the simulator:**
- It directly satisfies the requirement for multiple fake drivers.
- It generates predictable location updates for testing.
- It allows testing without physical devices or GPS permissions.
- It keeps the driver simulation independent of the dashboard.

### 2. Native WebSocket (`ws`) vs. Socket.IO

**Chosen: `ws`**

I used the `ws` library to implement direct WebSocket communication between clients and the backend.

**Alternative: Socket.IO**

Socket.IO provides additional features such as event-based communication, rooms and built-in reconnection handling.

**Why I chose `ws`:**
- The task specifically requires WebSocket communication.
- It is lightweight and keeps the communication layer simple.
- It gives me direct control over connections, messages, validation, broadcasting and reconnection logic.
- It helped me understand how the WebSocket protocol works rather than relying on a higher-level abstraction.

## Bonus Features

- Reconnection logic for drivers and the dashboard.
- Saved location history (last 100 points per driver) with a trail displayed on the map.

## Edge Cases Handled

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

- Token authentication for WebSocket connections.
- Redis for driver locations and history.
- Automated tests.
- TypeScript.
- Offline status independent of the browser's clock.
- Driver names managed by the backend.
- Road-following routes in the simulator.