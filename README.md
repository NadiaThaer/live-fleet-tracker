# Live Fleet Tracker

Five simulated drivers send GPS locations over WebSocket, and a web dashboard shows them moving live on a map.

## How to Start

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
- Trail history is kept after stopping. To delete it permanently, run `docker compose down -v`.
- Driver-5 (Ashraf) stops sending after 10 updates on purpose, to demonstrate offline detection. To bring him back, restart the simulator using `docker compose restart simulator`.

## How It Works

**Simulator → (WebSocket) → Backend → (WebSocket) → Dashboard**

![Architecture diagram](docs/architecture.png)

- `backend/`: receives, validates, stores and broadcasts driver locations.
- `simulator/`: moves five fake drivers, each sending location updates every 2–3 seconds.
- `frontend/`: displays the live map, driver list, online/offline status and location trails.

### System Flow

1. The simulator creates five drivers and generates location updates.
2. Each driver sends its location to the backend through a WebSocket connection.
3. The backend validates incoming messages and updates the latest location for each driver.
4. Accepted updates are added to the driver's history and broadcast to connected dashboards.
5. The dashboard receives updates and moves the corresponding map markers without refreshing.
6. When a dashboard connects or reconnects, it receives a snapshot containing the current drivers and saved history.

The backend also exposes `GET /drivers` to retrieve the current driver snapshot.

## Design Decisions & Trade-offs

I considered different approaches for implementing the real-time tracking system and chose the ones that best matched the task requirements.

### 1. Driver Simulator vs. Browser GPS

**Chosen: Separate Driver Simulator**

The task required 3–5 fake drivers sending location updates every 2–3 seconds.

I used a separate simulator that generates GPS coordinates for five drivers and sends them to the backend.

**Alternative: Browser Geolocation API**

I could have used `navigator.geolocation` to collect real GPS coordinates from a driver's browser. However, this would require location permissions and multiple devices or simulated browser locations to test several drivers.

**Why I chose the simulator:**
- It directly satisfies the requirement for multiple fake drivers.
- It generates predictable location updates for testing.
- It allows testing without physical devices or GPS permissions.
- It keeps driver simulation independent of the dashboard.

### 2. Native WebSocket (`ws`) vs. Socket.IO

**Chosen: `ws`**

I used the `ws` library to implement direct WebSocket communication between clients and the backend.

**Alternative: Socket.IO**

Socket.IO provides additional features such as event-based communication, rooms and built-in reconnection handling. It uses its own protocol and is not directly interchangeable with a native WebSocket client.

**Why I chose `ws`:**
- The task specifically requires WebSocket communication.
- It is lightweight and keeps the communication layer simple.
- It gives me direct control over connections, messages, validation, broadcasting and reconnection logic.
- It helped me understand how the WebSocket protocol works rather than relying on a higher-level abstraction.

### 3. In-Memory Driver State vs. Persistent History

**Chosen: In-Memory Map + JSON History File**

I use a JavaScript `Map` to store the latest known location of each driver while the backend is running.

Location history is stored separately in a JSON file inside a Docker named volume.

**Why I chose this approach:**
- A `Map` provides straightforward access to the latest location using the driver ID.
- The current driver state can be updated without keeping unnecessary duplicate records.
- The history file preserves location trails when containers are recreated.
- It avoids introducing a database for a task that does not require one.

**Trade-off:** The latest driver state is kept in memory and is rebuilt as drivers send new updates after a backend restart. The saved location history is restored from the persistent volume.

## Input Validation

Incoming WebSocket messages are validated before they are stored or broadcast.

The validation checks include:

| Field | Validation |
|---|---|
| JSON format | Malformed JSON is rejected. |
| Message format | The parsed message must be a JSON object, not `null` or an array. |
| `driverId` | Must be a non-empty string after trimming whitespace, with a maximum length of 50 characters. |
| `lat` | Must be a finite number between -90 and 90. |
| `lng` | Must be a finite number between -180 and 180. |
| `timestamp` | Must be a positive safe integer in milliseconds and cannot be more than 60 seconds in the future. |
| Message size | Incoming WebSocket messages are limited to 1 KB. |

The backend also ignores duplicate or older timestamps for an existing driver, preventing delayed messages from moving the marker back to an outdated location.

Invalid messages are rejected before they can update the driver's current location or be broadcast to dashboards.

## Bonus Features

- Reconnection logic for drivers and dashboard clients.
- Saved location history, limited to the last 100 points per driver.
- Live location trails displayed on the map.
- Automatic online/offline status detection.
- WebSocket ping/pong heartbeat checks.
- Initial snapshots for dashboards that connect late.
- Persistent history using a Docker named volume.

## Edge Cases Handled

| Case | Solution |
|---|---|
| Invalid JSON or message format | Rejected with an error message. |
| Invalid driver ID | Rejected if missing, empty, whitespace-only or too long. |
| Invalid coordinates | Rejected if non-numeric, non-finite or outside valid geographic ranges. |
| Invalid timestamp | Rejected if invalid, non-positive or too far in the future. |
| Very large message | Limited to 1 KB. |
| Old or duplicate update | Ignored, so markers do not jump back. |
| Too many unique drivers | New drivers are rejected after the configured limit of 1,000. Existing drivers can still update. |
| Driver stops sending | Shown offline after 10 seconds. |
| Different driver clock | Last-seen time uses the backend's server time. |
| Dead connection | Detected through ping/pong heartbeat checks. |
| Slow dashboard | Updates are skipped when its WebSocket buffer is full. |
| Connection drops | Reconnects with an increasing delay. |
| Dashboard opened late | Receives a snapshot of current drivers and saved history. |
| Backend restarts | Saved trails are reloaded from the Docker volume. |
| Unknown WebSocket path | Connection is closed. |

## Testing & Verification

I manually tested the backend, WebSocket communication, input validation, simulator, frontend and Docker setup.

The following table documents the test scenarios performed and their observed results.

**All listed tests passed.** The tests were performed manually using PowerShell, browser checks, REST requests, WebSocket clients and Docker commands.

### 1. Backend REST API Tests

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| API-01 | API availability | Send GET request to `/drivers`. | HTTP 200 response. | API returned HTTP 200. | PASS |
| API-02 | JSON response | Inspect the response format. | Valid JSON array. | Valid JSON array returned. | PASS |
| API-03 | Driver data structure | Inspect returned driver objects. | Required driver fields are present. | `driverId`, `lat`, `lng`, `timestamp`, `lastSeen` and `online` were present. | PASS |
| API-04 | Initial driver snapshot | Start the simulator and request `/drivers`. | Five simulated drivers are available. | Five drivers were returned. | PASS |
| API-05 | Live location changes | Compare two API snapshots approximately six seconds apart. | Active drivers have updated coordinates and last-seen values. | Drivers 1–4 updated; driver-5 remained unchanged as designed. | PASS |

### 2. WebSocket Tests

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| WS-01 | Driver connections | Restart the simulator and inspect its logs. | Five driver connections are established. | All five drivers connected. | PASS |
| WS-02 | Valid location update | Send a valid location message from a WebSocket client. | Backend stores the location. | The new driver and coordinates appeared in `/drivers`. | PASS |
| WS-03 | Dashboard broadcast | Send a location update while a dashboard is connected. | Dashboard receives an update event. | Update event was received. | PASS |
| WS-04 | Multiple dashboards | Open two dashboard clients and observe location changes. | Both dashboards receive the updates. | Both dashboards displayed synchronized driver positions and statuses. | PASS |
| WS-06 | Live update flow | Connect a dashboard, receive a snapshot, then send a new location update. | Dashboard receives the snapshot and subsequent update. | Both snapshot and update events were received. | PASS |
| WS-07 | Dashboard reconnection | Restart the backend while the dashboard is open. | Dashboard reconnects automatically. | Dashboard reconnected successfully. | PASS |
| WS-08 | Snapshot after reconnection | Connect a new dashboard client after the backend restart. | Current drivers and saved history are sent again. | Snapshot contained current drivers and history records. | PASS |

### 3. Input Validation Tests

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| VAL-01 | Malformed JSON | Send `{invalid json`. | Reject with `Invalid JSON`. | Correct error returned. | PASS |
| VAL-02 | Null message | Send JSON `null`. | Reject with `Invalid message format`. | Correct error returned. | PASS |
| VAL-03 | Invalid driver ID | Test numeric, empty and whitespace-only IDs. | Reject all invalid IDs. | All three cases were rejected. | PASS |
| VAL-04 | Driver ID length | Test IDs with 50 and 51 characters. | Accept 50; reject 51. | Both boundary cases behaved correctly. | PASS |
| VAL-05 | Latitude boundaries | Test 90, -90, 90.1 and -90.1. | Accept valid boundaries; reject out-of-range values. | All four cases behaved correctly. | PASS |
| VAL-06 | Longitude boundaries | Test 180, -180, 180.1 and -180.1. | Accept valid boundaries; reject out-of-range values. | All four cases behaved correctly. | PASS |
| VAL-07 | Non-numeric coordinates | Test numeric strings and null coordinate values. | Reject invalid coordinate types. | All four inputs were rejected. | PASS |
| VAL-08 | Invalid timestamps | Test zero, negative, string and excessively future timestamps. | Reject invalid timestamps. | All four inputs were rejected. | PASS |
| VAL-09 | Future timestamp tolerance | Test timestamps approximately 59 and 61 seconds ahead. | Accept within the configured tolerance; reject beyond it. | 59 seconds was accepted and 61 seconds was rejected. | PASS |
| VAL-10 | Duplicate and old timestamps | Send newer, older and equal timestamps for the same driver. | Ignore older and duplicate updates. | The original latest location was preserved. | PASS |
| VAL-11 | Maximum payload size | Send a WebSocket message larger than 1 KB. | Reject oversized message. | Connection closed with code 1009 (message too big). | PASS |

### 4. Simulator Tests

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| SIM-01 | Driver connections | Restart the simulator and inspect connection logs. | Five simulated drivers connect. | All five connection messages appeared. | PASS |
| SIM-02 | Periodic updates | Compare API snapshots approximately seven seconds apart. | Active drivers send new coordinates every 2–3 seconds. | Drivers 1–4 had updated coordinates and last-seen values. | PASS |
| SIM-03 | Offline detection | Wait more than 10 seconds after driver-5 stops sending. | Driver-5 becomes offline while active drivers remain online. | Driver-5 was offline; drivers 1–4 remained online. | PASS |
| SIM-04 | Driver recovery | Send new updates for an offline test driver. | Driver becomes online again after a fresh update. | `recovery-test` returned to online status. | PASS |

### 5. Frontend Tests

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| FE-01 | Initial dashboard rendering | Open the dashboard with five active simulator drivers. | Five drivers and their markers appear correctly. | All five drivers were displayed on the map and in the list. | PASS |
| FE-02 | Live location updates | Observe a driver while comparing API snapshots. | Marker and driver list update without refreshing the dashboard. | Both updated automatically. | PASS |
| FE-03 | Offline detection | Wait for driver-5 to stop sending updates. | Driver-5 becomes offline; other drivers remain online. | Ashraf was offline and the other four remained online. | PASS |
| FE-04 | Driver recovery | Send repeated updates for an offline test driver. | Driver returns online and its marker updates. | `recovery-test` returned online and its marker moved. | PASS |
| FE-05 | Live trail updates | Observe a moving driver for approximately 15–20 seconds. | Trail extends as new location updates arrive. | The trail extended behind the moving marker. | PASS |
| FE-06 | Trail persistence after refresh | Refresh the dashboard and inspect a driver's trail. | Previous location trail is restored. | The previous trail appeared again. | PASS |

### 6. Docker Persistence Test

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| PERSIST-01 | History persistence | Stop containers using `docker compose down`, restart the backend and inspect the history snapshot. | Saved location history remains available after container recreation. | History records for multiple drivers were restored successfully. | PASS |

### 7. Full Stack and Regression Tests

| Test ID | Scenario | Test Procedure / Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| REG-01 | Full stack startup | Run `docker compose down`, rebuild with `docker compose up --build -d`, and inspect containers. | Backend, frontend and simulator start successfully. | All three containers were running. API and dashboard were accessible, and saved trails were restored. | PASS |
| REG-02 | Combined regression test | Observe the dashboard for approximately 15 seconds after a fresh startup. | Active drivers move, driver-5 remains offline and trails continue updating. | All observed behaviors matched expectations. | PASS |

**Testing notes:**
- Tests were executed manually; this table does not represent an automated test suite.
- Validation boundary tests include multiple inputs within one test scenario.
- The exact future timestamp boundary of 60 seconds was not independently verified because of timing differences between the client and server. The 59-second and 61-second cases were verified.
- `WS-05` was not included because its result was not independently documented.
- The intentional offline behavior of driver-5 was tested separately from recovery using `recovery-test`.

## How I Approached This Task

- **Requirements first:** I built the required features before the bonuses.
- **Small steps:** Backend, simulator, Docker, then dashboard, checking each part as I went.
- **Expect failures:** Connections can drop and incoming data can be invalid.
- **Keep it simple:** I chose tools that are clear and widely used.
- **Ask why:** When something was new to me, such as Docker and WebSockets, I focused on understanding why it was needed.
- **Test as I build:** I checked API responses, WebSocket behavior, validation, reconnection, persistence and frontend updates.
- **AI assistance:** I used an AI assistant for guidance, code suggestions and technical explanations. I reviewed and tested the implementation throughout development.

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
- Redis for shared driver state and history when scaling across multiple backend instances.
- Automated tests.
- TypeScript.
- Server-side offline status management independent of browser time.
- Driver names managed by the backend.
- Road-following routes in the simulator.
- More detailed trail visualization, including visible location points.
- Load testing with increasing numbers of simulated drivers to measure resource usage and message throughput.