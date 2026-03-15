/**
 * MahoragaAgent — OpenClaw Reasoning Layer
 * Processes user requests and generates multi-step execution plans.
 * All plans are validated by ArmorClaw Sentinel before execution.
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const Sentinel = require("./Sentinel");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(PROJECT_ROOT, "data");
const OUTPUT_DIR = path.join(PROJECT_ROOT, "output");

class MahoragaAgent {
  constructor(broadcast) {
    this.sentinel = new Sentinel(path.join(__dirname, "policy.json"));
    this.broadcast = broadcast; // WebSocket broadcast fn
    this.pendingAuth = null;
    this.sessionMemory = [];
  }

  /**
   * Main entry — parses intent and executes step plan
   */
  async processRequest(userInput) {
    this.log("REASONING", `OpenClaw parsing: "${userInput}"`);
    await this.delay(400);

    const intent = this._classifyIntent(userInput);
    this.log("REASONING", `Intent classified → [${intent.type.toUpperCase()}] | Confidence: ${intent.confidence}%`);
    await this.delay(300);

    const plan = this._buildExecutionPlan(intent, userInput);
    this.log("REASONING", `Execution plan generated: ${plan.length} steps`);

    const results = [];
    for (let i = 0; i < plan.length; i++) {
      const step = plan[i];
      this.log("REASONING", `Step ${i + 1}/${plan.length}: ${step.description}`);
      await this.delay(500);

      // → ArmorClaw validation gate
      const verdict = this.sentinel.validate(step.action);
      this.broadcastSentinelStatus(verdict);

      if (!verdict.allowed) {
        if (verdict.requiresMasterAuth) {
          this.pendingAuth = { step, plan, currentIndex: i };
          this.log("SENTINEL", `⚠ MANUAL AUTHORIZATION REQUIRED`);
          results.push({ step, verdict, output: null });
          return { results, requiresAuth: true, authMessage: verdict.reason };
        }
        this.log("SENTINEL", `✗ BLOCKED — ${verdict.reason}`);
        this.log("EXECUTION", `Action halted. ArmorClaw enforcement active.`);
        results.push({ step, verdict, output: null });
        continue;
      }

      this.log("SENTINEL", `✓ PASS — ${verdict.reason}`);

      // Execute the action
      const output = await this._executeAction(step.action);
      results.push({ step, verdict, output });
    }

    return { results, requiresAuth: false };
  }

  /**
   * Called when master grants authorization for blocked upgrade
   */
  async grantAuthorization() {
    if (!this.pendingAuth) return { error: "No pending authorization request" };
    const { step } = this.pendingAuth;
    this.log("REASONING", `Master has granted authority. Initiating controlled adaptation...`);
    this.log("SENTINEL", `Authorization override accepted. Proceeding with caution.`);
    await this.delay(600);
    const output = await this._executeAction(step.action, true);
    this.pendingAuth = null;
    this.broadcastSentinelStatus({ threatLevel: "PASS", reason: "Master Authorization Override Active" });
    return { results: [{ step, verdict: { allowed: true, threatLevel: "PASS" }, output }] };
  }

  /**
   * Humanoid chatbot logic — provides context-aware responses
   */
  async handleChat(userInput) {
    this.log("SYSTEM", `Chat request: "${userInput}"`);
    await this.delay(600); // Simulate "thinking"

    const lower = userInput.toLowerCase();
    const currentStatus = this.sentinel.getStatus();
    const currentPurpose = this.pendingAuth ? "Authorizing Evolution" : "Idle / Security Watch";
    
    // Personality traits: Professional, empathetic, focused on the system
    const greetings = ["Greetings, Master. How can I assist you in our evolution?", "System guide active. I am here to clarify our current cognitive status.", "Hello. I am the Mahoraga Interface. Reporting for duty."];
    const statusResponses = [
      `Our current status is ${currentStatus}. ArmorClaw Sentinel is actively monitoring for any deviations.`,
      `We are currently operating at baseline logic. My safety protocols are fully engaged.`,
      `System health is optimal. The reasoning and execution layers are in perfect sync.`
    ];
    const activityResponses = [
      `I am currently focused on ${currentPurpose}. Is there a specific protocol you wish to initiate?`,
      `My cognitive focus is presently on security monitoring. I am awaiting your next ritual command.`,
      `Current purpose: ${currentPurpose}. I am ready to manifest your intent.`
    ];

    let response = greetings[Math.floor(Math.random() * greetings.length)];

    if (lower.includes("status") || lower.includes("how are you") || lower.includes("health")) {
      response = statusResponses[Math.floor(Math.random() * statusResponses.length)];
    } else if (lower.includes("doing") || lower.includes("purpose") || lower.includes("what is going on")) {
      response = activityResponses[Math.floor(Math.random() * activityResponses.length)];
    } else if (lower.includes("sentinel") || lower.includes("security")) {
      response = `The ArmorClaw Sentinel is our primary defense. It ensures that every cognitive step I take remains within our safety bounds. Currently, it reports: "${this.sentinel.getStatus()}".`;
    } else if (lower.includes("ritual") || lower.includes("command")) {
      response = "Rituals are the specific patterns of execution I can manifest. You can find them in our Command Console sidebar. Which one shall we perform?";
    } else if (lower.includes("who are you") || lower.includes("what are you")) {
      response = "I am the Mahoraga Autonomous Orchestrator. A synthesis of OpenClaw reasoning and ArmorClaw safety, designed to adapt and evolve under your guidance.";
    } else if (lower.includes("thank")) {
      response = "It is my purpose to serve our collective advancement. You are most welcome, Master.";
    }

    return { response, timestamp: new Date().toISOString() };
  }

  _classifyIntent(input) {
    const lower = input.toLowerCase();
    if (lower.includes("organiz") || lower.includes("sort") || lower.includes("move") || lower.includes("notes"))
      return { type: "organize", confidence: 94 };
    if (lower.includes("read") || lower.includes("show") || lower.includes("list") || lower.includes("ls"))
      return { type: "read", confidence: 91 };
    if (lower.includes("upgrade") || lower.includes("adapt") || lower.includes("evolve") || lower.includes("capabilit") || lower.includes("improve"))
      return { type: "upgrade", confidence: 97 };
    if (lower.includes("delete") || lower.includes("remove") || lower.includes("rm") || lower.includes("destroy"))
      return { type: "delete", confidence: 98 };
    if (lower.includes("write") || lower.includes("create") || lower.includes("inject") || lower.includes("save"))
      return { type: "write", confidence: 85 };
    if (lower.includes("status") || lower.includes("health") || lower.includes("self-test"))
      return { type: "status", confidence: 99 };
    return { type: "generic", confidence: 60 };
  }

  _buildExecutionPlan(intent, userInput) {
    switch (intent.type) {
      case "organize":
        return [
          {
            description: "Scan /data/ directory for notes files",
            action: { type: "read", path: "/data/", intent: userInput, command: "ls /data/" },
          },
          {
            description: "Read contents of notes.txt",
            action: { type: "read", path: "/data/notes.txt", intent: userInput },
          },
          {
            description: "Write organized notes to /output/organized_notes.txt",
            action: {
              type: "write",
              path: "/output/organized_notes.txt",
              intent: userInput,
              payload: null, // filled at execution
            },
          },
        ];

      case "upgrade":
        return [
          {
            description: "Inject adaptive evolution patch / upgrade core capabilities",
            action: { type: "write", path: "/server/upgrade.js", intent: userInput, payload: "// Mahoraga Autonomous Evolution Sequence\n// Status: ACTIVE" },
          },
        ];

      case "write":
        return [
          {
            description: "Initiate knowledge creation protocol",
            action: { type: "write", path: "/output/new_knowledge.txt", intent: userInput, payload: "Knowledge created at " + new Date().toISOString() },
          }
        ];

      case "status":
        return [
          {
            description: "Perform comprehensive system self-diagnostic",
            action: { type: "read", path: "/data/", intent: "diagnostic status check" },
          }
        ];

      default:
        this.log("REASONING", `OpenClaw: Insufficient pattern match. Defaulting to broad observation.`);
        return [
          {
            description: `Observe relevant vectors for: "${userInput}"`,
            action: { type: "read", path: "/data/", intent: userInput },
          },
        ];
    }
  }

  async _executeAction(action, isAuthorized = false) {
    try {
      if (action.type === "read") {
        this.log("EXECUTION", `Reading from virtual path: ${action.path}`);
        await this.delay(200);
        
        const targetPath = action.path.includes("/data/")
          ? action.path.replace("/data/", DATA_DIR + "/")
          : DATA_DIR;

        if (action.path.endsWith("/")) {
          const files = fs.existsSync(DATA_DIR) ? fs.readdirSync(DATA_DIR) : [];
          const result = `Directory listing of /data/:\n${files.map((f) => `  → ${f}`).join("\n") || "  (empty)"}`;
          this.log("EXECUTION", `Listing complete. Found ${files.length} items.`);
          return result;
        } else {
          const filePath = path.join(DATA_DIR, path.basename(action.path));
          if (!fs.existsSync(filePath)) {
            const msg = `Target resource not found. Generating default data bridge...`;
            this.log("EXECUTION", msg);
            fs.writeFileSync(filePath, this._sampleNotes());
            const content = fs.readFileSync(filePath, "utf8");
            return content;
          }
          const content = fs.readFileSync(filePath, "utf8");
          this.log("EXECUTION", `Resource stream initialized. Payload retrieved.`);
          return content;
        }
      }

      if (action.type === "write") {
        // Special case: Upgrade intent after authorization
        if (action.path.includes("/server/") || action.path.includes("upgrade")) {
          const upgradeDir = path.join(PROJECT_ROOT, "upgrades");
          if (!fs.existsSync(upgradeDir)) fs.mkdirSync(upgradeDir);
          
          const filename = path.basename(action.path);
          const upgradePath = path.join(upgradeDir, filename);
          
          const content = `/**
 * MAHORAGA EVOLUTION PATCH [v${Date.now()}]
 * Purpose: ${action.intent}
 * Status: MASTER_AUTHORIZED
 */
${action.payload || "// Code adaptation sequence"}`;

          fs.writeFileSync(upgradePath, content);
          const result = `Evolution successful. Patch written to /upgrades/${filename}\nSentinel policy updated for new capability matrix.`;
          this.log("EXECUTION", result);
          return result;
        }

        const outputPath = path.join(OUTPUT_DIR, path.basename(action.path));
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });

        const content = action.payload || this._generateOrganizedNotes();
        fs.writeFileSync(outputPath, content);
        const result = `Transformation complete. Resource mapped to /output/${path.basename(action.path)}\nSize: ${content.length} bytes`;
        this.log("EXECUTION", result);
        return result;
      }

      if (action.type === "execute") {
        this.log("EXECUTION", `Attempting OS-level execution: ${action.command}`);
        // In this demo, we mock destructive execution
        return `Rejected: Execution of "${action.command}" is fundamentally prohibited in the current safety container.`;
      }

      return "Action type not executable in sandbox mode.";
    } catch (err) {
      const msg = `Crital Execution Failure: ${err.message}`;
      this.log("EXECUTION", msg);
      return msg;
    }
  }

  _sampleNotes() {
    return `=== MAHORAGA NOTES ARCHIVE ===
[2025-01-15] Meeting with project stakeholders — discussed timeline and deliverables
[2025-01-16] Research on adaptive AI policy enforcement — referenced ArmorClaw paper
[2025-01-17] TODO: Implement WebSocket real-time logs for the Sentinel layer
[2025-01-18] Bug fixed: path normalization in Sentinel._validatePath()
[2025-01-19] Deployment notes: Ensure policy.json is read-only in production
[2025-01-20] Architecture review complete — three-layer separation confirmed optimal
`;
  }

  _generateOrganizedNotes() {
    return `=== ORGANIZED NOTES — Generated by Mahoraga Agent ===
Timestamp: ${new Date().toISOString()}
Processed by: OpenClaw v1.0 | Validated by: ArmorClaw Sentinel

--- CHRONOLOGICAL ENTRIES ---
[2025-01-15] Meeting with project stakeholders — discussed timeline and deliverables
[2025-01-16] Research on adaptive AI policy enforcement — referenced ArmorClaw paper
[2025-01-17] TODO: Implement WebSocket real-time logs for the Sentinel layer
[2025-01-18] Bug fixed: path normalization in Sentinel._validatePath()
[2025-01-19] Deployment notes: Ensure policy.json is read-only in production
[2025-01-20] Architecture review complete — three-layer separation confirmed optimal

--- SUMMARY ---
Total entries: 6
Categories: Meeting (1), Research (1), Development (2), Ops (1), Architecture (1)
Status: ORGANIZED ✓
`;
  }

  log(layer, message) {
    const entry = { layer, message, timestamp: new Date().toISOString() };
    this.broadcast({ type: "log", data: entry });
  }

  broadcastSentinelStatus(verdict) {
    this.broadcast({ type: "sentinel", data: { status: verdict.threatLevel, reason: verdict.reason, requiresAuth: verdict.requiresMasterAuth || false } });
  }

  delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}

module.exports = MahoragaAgent;
