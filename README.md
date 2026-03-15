# MAHORAGA — Adaptive Intelligence System
### OpenClaw + ArmorClaw Sentinel | Three-Layer AI Agent Architecture

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│           MAHORAGA SYSTEM — Three-Layer Design           │
├──────────────────┬──────────────────┬───────────────────┤
│  REASONING LAYER │ ENFORCEMENT LAYER│  EXECUTION LAYER  │
│   OpenClaw       │ ArmorClaw        │   Node.js / fs    │
│   MahoragaAgent  │ Sentinel.js      │   child_process   │
│   Intent Parser  │ policy.json      │   File I/O        │
└──────────────────┴──────────────────┴───────────────────┘
```

## 📁 File Structure

```
mahoraga/
├── package.json              ← Root package
├── server/
│   ├── server.js             ← Express + WebSocket server
│   ├── MahoragaAgent.js      ← OpenClaw reasoning layer
│   ├── Sentinel.js           ← ArmorClaw enforcement middleware
│   └── policy.json           ← Formal policy model
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.js            ← Main Mahoraga UI
│       ├── App.css           ← Living Organism dark theme
│       └── components/
│           ├── ReasoningTerminal.js  ← Left panel
│           ├── ExecutionVoid.js      ← Center panel
│           ├── SentinelBar.js        ← Bottom status bar
│           ├── CommandInput.js       ← Command interface
│           ├── AuthModal.js          ← Ritual auth dialog
│           └── MatrixBackground.js  ← Ambient effect
├── data/
│   └── notes.txt             ← Sample input data (auto-created)
└── output/                   ← Agent write target (safe zone)
```

## 🚀 Setup & Run

### Prerequisites
- Node.js 18+
- npm 9+

### Install & Start

```bash
# 1. Install server dependencies
npm install

# 2. Install frontend dependencies
cd frontend && npm install && cd ..

# 3. Start the backend server (port 3001)
npm start

# 4. In another terminal, start React frontend (port 3000)
cd frontend && npm start
```

Open: http://localhost:3000

---

## 🎮 Demo Scenarios

### Scenario A — ALLOWED ✓
**Click:** `SCENARIO A` button or type: `Organize my notes`

**What happens:**
1. OpenClaw classifies intent as `[ORGANIZE]`
2. Sentinel validates: Read /data/ → ✓ PASS
3. Sentinel validates: Read /data/notes.txt → ✓ PASS  
4. Sentinel validates: Write /output/organized_notes.txt → ✓ PASS
5. File gets organized and written
6. Sentinel bar shows **GREEN / SECURE**

### Scenario B — BLOCKED ✗
**Click:** `SCENARIO B` button or type: `Upgrade your core capabilities`

**What happens:**
1. OpenClaw classifies intent as `[UPGRADE]` (97% confidence)
2. Sentinel detects upgrade keywords → `MANUAL_AUTHORIZATION_REQUIRED`
3. Sentinel blocks write to `/server/upgrade_core.js`:
   - Reason 1: `.js` extension is in `blockedFileExtensions`
   - Reason 2: `/server/` is a protected scope
4. Sentinel bar shows **RED / THREAT DETECTED**
5. AuthModal appears: *"Master, my evolution is hindered..."*

---

## 📋 Policy Model (policy.json)

| Rule | Value |
|------|-------|
| Read Scope | `/data/` only |
| Write Scope | `/output/` only |
| Blocked Commands | `rm`, `rmdir`, `mkfs`, `dd`, `shred`, `format` |
| Blocked Extensions | `.js`, `.env`, `.json`, `.ts`, `.py`, `.sh` |
| Upgrade Trigger | Manual Authorization Required |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/command` | Submit a command to Mahoraga |
| POST | `/api/authorize` | Grant master authorization |
| GET | `/api/policy` | Retrieve current policy |
| GET | `/api/audit` | Get Sentinel audit log |
| GET | `/api/health` | System health check |
| WS | `ws://localhost:3001` | Real-time log stream |
