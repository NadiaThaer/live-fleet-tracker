import WebSocket from 'ws';

const URL = process.env.WS_URL || 'ws://localhost:3000/ws/driver';
const TOKEN = process.env.AUTH_TOKEN || 'dev-token';
function startDriver(number) {

  const driverId = `driver-${number}`;
  // Start at Ramallah each driver in a different place
  let lat = 31.9038 + (number - 3) * 0.004;
  let lng = 35.2034 + (number - 3) * 0.003;
  let heading = Math.random() * 2 * Math.PI;
  let retryDelay = 1000;
  let sent = 0;

  function connect() {
    const ws = new WebSocket(`${URL}?token=${encodeURIComponent(TOKEN)}`);    let timer;

    const sendLocation = () => {
      // driver-5 goes silent after 10 updates, to demonstrate "offline"
      if (number === 5 && sent >= 10) return;

      heading += (Math.random() - 0.5) * 0.6; // gentle turns
      lat += Math.cos(heading) * 0.0003;
      lng += Math.sin(heading) * 0.0003;

      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ driverId, lat, lng, timestamp: Date.now() }));
        sent++;
      }
      timer = setTimeout(sendLocation, 2000 + Math.random() * 1000); // 2-3s
    };

    ws.on('open', () => {
      console.log(`${driverId} connected`);
      retryDelay = 1000;
      sendLocation();
    });
    ws.on('message', (data) => console.warn(`${driverId}: ${data}`));
    ws.on('error', (err) => console.error(`${driverId}: ${err.code || err.message}`));
    ws.on('close', () => {
      clearTimeout(timer);
      console.log(`${driverId} disconnected, retrying in ${retryDelay / 1000}s`);
      setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 10_000);
    });
  }

  connect();
}

for (let number = 1; number <= 5; number++) startDriver(number);

process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));