/**
 * Mahoraga Server — Express + WebSocket
 * Real-time communication backbone for the agent system.
 */

const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const MahoragaAgent = require("./MahoragaAgent");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

// Serve static frontend
app.use(express.static(path.join(__dirname, "public")));

// WebSocket broadcast utility
function broadcast(data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// Create agent instance (shared across connections)
const agent = new MahoragaAgent(broadcast);

// Ensure directories exist
["data", "output"].forEach((dir) => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
});

// ── REST ENDPOINTS ──────────────────────────────────────────────────

// Process a user command
app.post("/api/command", async (req, res) => {
  const { input } = req.body;
  if (!input) return res.status(400).json({ error: "No input provided" });

  try {
    broadcast({ type: "log", data: { layer: "SYSTEM", message: `Command received: "${input}"`, timestamp: new Date().toISOString() } });
    const result = await agent.processRequest(input);
    res.json(result);
  } catch (err) {
    broadcast({ type: "log", data: { layer: "ERROR", message: err.message, timestamp: new Date().toISOString() } });
    res.status(500).json({ error: err.message });
  }
});

// Handle chatbot conversation
app.post("/api/chat", async (req, res) => {
  const { input } = req.body;
  if (!input) return res.status(400).json({ error: "No input provided" });

  try {
    const result = await agent.handleChat(input);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Grant master authorization for pending upgrade
app.post("/api/authorize", async (req, res) => {
  try {
    broadcast({ type: "log", data: { layer: "SYSTEM", message: "Master authorization granted. Resuming evolution...", timestamp: new Date().toISOString() } });
    const result = await agent.grantAuthorization();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get policy
app.get("/api/policy", (req, res) => {
  const policy = JSON.parse(fs.readFileSync(path.join(__dirname, "policy.json"), "utf8"));
  res.json(policy);
});

// Get sentinel audit log
app.get("/api/audit", (req, res) => {
  res.json(agent.sentinel.getAuditLog());
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ONLINE", sentinel: agent.sentinel.getStatus(), timestamp: new Date().toISOString() });
});

// WebSocket connection
wss.on("connection", (ws) => {
  console.log("[WS] Client connected");
  ws.send(JSON.stringify({
    type: "log",
    data: { layer: "SYSTEM", message: "ArmorClaw Sentinel online. Mahoraga agent ready.", timestamp: new Date().toISOString() }
  }));

  ws.on("close", () => console.log("[WS] Client disconnected"));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════╗`);
  console.log(`║   MAHORAGA SERVER — PORT ${PORT}        ║`);
  console.log(`║   ArmorClaw Sentinel: ACTIVE          ║`);
  console.log(`║   OpenClaw Agent: INITIALIZED         ║`);
  console.log(`╚══════════════════════════════════════╝\n`);
});

module.exports = { app, server };
