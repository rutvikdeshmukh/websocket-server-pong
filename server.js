// const express = require("express");
// const http = require("http");
// const url = require("url");
// const { v4: uuidv4 } = require("uuid");
// const { WebSocketServer, WebSocket } = require("ws");

// const app = express();
// const server = http.createServer(app);

// const WEBSOCKET_CONFIG = {
//   PATH: "/ws",
//   PING_INTERVAL: 5000,
//   PONG_TIMEOUT: 3000,
// };

// const clients = new Map(); // clientId -> client object

// // WebSocket Server
// const wss = new WebSocketServer({ server, path: WEBSOCKET_CONFIG.PATH });

// wss.on("connection", (ws, req) => {
//   const query = url.parse(req.url || "", true).query;
//   const connectionId = uuidv4();

//   const client = {
//     id: connectionId,
//     ws,
//     userId: query.userId,
//     clientId: query.clientId,
//     lastPing: Date.now(),
//   };

//   clients.set(connectionId, client);

//   console.log(
//     `🔗 Client connected: userId=${client.userId}, clientId=${client.clientId}`
//   );

//   ws.on("pong", () => {
//     client.lastPing = Date.now();
//   });

//   ws.on("close", () => {
//     console.log(`❌ Disconnected: ${client.userId}`);
//     clients.delete(connectionId);
//   });
// });

// // Broadcast helper
// function broadcastToClients(criteria, message) {
//   clients.forEach((client) => {
//     const matches = Object.entries(criteria).every(([key, value]) => {
//       return value === undefined || client[key] === value;
//     });

//     if (matches && client.ws.readyState === WebSocket.OPEN) {
//       client.ws.send(JSON.stringify(message));
//     }
//   });
// }

// // Ping/Pong mechanism
// setInterval(() => {
//   const now = Date.now();
//   clients.forEach((client, id) => {
//     if (
//       now - client.lastPing >
//       WEBSOCKET_CONFIG.PING_INTERVAL + WEBSOCKET_CONFIG.PONG_TIMEOUT
//     ) {
//       console.log(`⚠️ Terminating stale connection: ${client.userId}`);
//       client.ws.terminate();
//       clients.delete(id);
//     } else if (client.ws.readyState === WebSocket.OPEN) {
//       client.ws.ping();
//     }
//   });
// }, WEBSOCKET_CONFIG.PING_INTERVAL);

// // API to unassign module
// app.post("/unassign-module/:clientId", (req, res) => {
//   const clientId = req.params.clientId;

//   console.log(
//     `🚨 Module unassigned for clientId=${clientId}, broadcasting refresh message`
//   );

//   broadcastToClients(
//     { clientId },
//     {
//       type: "MODULE_UNASSIGNED",
//       payload: { reason: "Module removed, please refresh" },
//       timestamp: Date.now(),
//       messageId: uuidv4(),
//     }
//   );

//   res.json({ status: "Broadcast sent" });
// });

// server.listen(4000, () => {
//   console.log("✅ Server running at http://localhost:4000");
//   console.log(
//     `✅ WebSocket running at ws://localhost:4000${WEBSOCKET_CONFIG.PATH}`
//   );
// });

// server-x.js
const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const { createProxyServer } = require("http-proxy");

const app = express();
const HTTP_PORT = 4000;
const WS_TARGET = "ws://localhost:4001";

// Proxy normal HTTP (not used here but available)
app.use(
  "/api",
  createProxyMiddleware({
    target: "http://localhost:4001",
    changeOrigin: true,
  })
);

// Proxy WebSocket traffic
const wsProxy = createProxyServer({ ws: true });

const server = app.listen(HTTP_PORT, () =>
  console.log(`🚀 X-server (proxy) running on http://localhost:${HTTP_PORT}`)
);

server.on("upgrade", (req, socket, head) => {
  console.log("server: 4000 proxung reqiest");

  // Extract target domain from query
  const url = new URL(req.url, "http://localhost");
  const target = url.searchParams.get("targetDomain");
  wsProxy.ws(req, socket, head, { target });
});
