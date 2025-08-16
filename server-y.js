// server-y.js
const http = require("http");
const WebSocket = require("ws");

const PORT = 4001;
const WEBSOCKET_CONFIG = {
  PING_INTERVAL: 10000, // 10s
  PONG_TIMEOUT: 5000, // 5s
};

// Create an HTTP server
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("✅ Y-server is running\n");
});

// Attach WebSocket server to the HTTP server
const wss = new WebSocket.Server({ server });

const clients = new Map();

wss.on("connection", (ws, req) => {
  const params = new URL(req.url, `ws://${req.headers.host}`).searchParams;
  const userId = params.get("userId") || `user-${Date.now()}`;
  const clientId = params.get("clientId") || `client-${Date.now()}`;
  const id = `${userId}:${clientId}`;

  clients.set(id, { ws, lastPing: Date.now(), userId: id, userId, clientId });
  console.log(
    `✅ Client connected to Y-server (userId=${userId}, clientId=${clientId})`
  );

  // Track pong responses
  ws.on("pong", () => {
    clients.get(id).lastPing = Date.now();
  });

  ws.on("message", (msg) => {
    console.log(`📩 Y-server received: ${msg}`);
    ws.send(`Echo from Y: ${msg}`);
  });

  ws.on("close", () => {
    console.log(`❌ Client ${id} disconnected`);
    clients.delete(id);
  });
});

// Ping/Pong mechanism
setInterval(() => {
  const now = Date.now();
  clients.forEach((client, id) => {
    if (
      now - client.lastPing >
      WEBSOCKET_CONFIG.PING_INTERVAL + WEBSOCKET_CONFIG.PONG_TIMEOUT
    ) {
      console.log(`⚠️ Terminating stale connection: ${client.userId}`);
      client.ws.terminate();
      clients.delete(id);
    } else if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.ping();
    }
  });
}, WEBSOCKET_CONFIG.PING_INTERVAL);

// Start the HTTP + WebSocket server
server.listen(PORT, () => {
  console.log(`🚀 Y-server running on http://localhost:${PORT}`);
  console.log(`   WebSocket available at ws://localhost:${PORT}`);
});
