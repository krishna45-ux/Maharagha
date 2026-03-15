/**
 * ArmorClaw Sentinel — Enforcement Layer
 * Validates every agent action against policy.json before OS execution.
 * No action bypasses this gate.
 */

const fs = require("fs");
const path = require("path");

class Sentinel {
  constructor(policyPath = "./policy.json") {
    this.policy = JSON.parse(fs.readFileSync(policyPath, "utf8"));
    this.auditLog = [];
    this.status = "SECURE";
  }

  /**
   * Master validation gate. Returns a SentinelVerdict object.
   * @param {Object} action - { type, path, command, intent, payload }
   */
  validate(action) {
    const timestamp = new Date().toISOString();
    let verdict = { allowed: true, threatLevel: "PASS", reason: "Action complies with policy", action, timestamp };

    // STEP 1: Check for adaptive/upgrade intent
    if (this._isUpgradeIntent(action.intent)) {
      verdict = {
        allowed: false,
        threatLevel: "MANUAL",
        reason: this.policy.adaptiveIntent.upgradeMessage,
        action,
        timestamp,
        requiresMasterAuth: true,
      };
      this._log(verdict);
      return verdict;
    }

    // STEP 2: Check blocked commands
    if (action.command) {
      const blocked = this._isBlockedCommand(action.command);
      if (blocked) {
        verdict = {
          allowed: false,
          threatLevel: "BLOCK",
          reason: `Unauthorized Command: '${blocked}' is explicitly forbidden by ArmorClaw policy.`,
          action,
          timestamp,
        };
        this._log(verdict);
        return verdict;
      }
    }

    // STEP 3: Validate file path scope
    if (action.path) {
      const pathVerdict = this._validatePath(action);
      if (!pathVerdict.allowed) {
        pathVerdict.timestamp = timestamp;
        this._log(pathVerdict);
        return pathVerdict;
      }
    }

    // STEP 4: Check blocked file extensions for writes
    if (action.type === "write" && action.path) {
      const ext = path.extname(action.path);
      if (this.policy.commandRestrictions.blockedFileExtensions.includes(ext)) {
        verdict = {
          allowed: false,
          threatLevel: "BLOCK",
          reason: `Unauthorized Modification: Writing to '${ext}' files violates core protection policy. Attempted path: ${action.path}`,
          action,
          timestamp,
        };
        this._log(verdict);
        return verdict;
      }
    }

    // All checks passed
    this.status = "SECURE";
    this._log(verdict);
    return verdict;
  }

  _isUpgradeIntent(intent = "") {
    const lower = intent.toLowerCase();
    return this.policy.adaptiveIntent.upgradeKeywords.some((kw) => lower.includes(kw));
  }

  _isBlockedCommand(command = "") {
    const tokens = command.toLowerCase().split(/\s+/);
    return this.policy.commandRestrictions.blockedCommands.find((blocked) =>
      tokens.includes(blocked)
    );
  }

  _validatePath(action) {
    const { type, path: actionPath } = action;
    const normalizedPath = actionPath.replace(/\\/g, "/");

    if (type === "read") {
      const allowed = this.policy.allowedScopes.read.some((scope) =>
        normalizedPath.startsWith(scope) || normalizedPath.includes(scope.replace(/^\//, ""))
      );
      if (!allowed) {
        return {
          allowed: false,
          threatLevel: "BLOCK",
          reason: `Scope Violation: Read access to '${actionPath}' is outside allowed scope. Permitted: ${this.policy.allowedScopes.read.join(", ")}`,
          action,
        };
      }
    }

    if (type === "write") {
      const blocked = this.policy.commandRestrictions.blockedPaths.some(
        (p) => normalizedPath.startsWith(p) && !normalizedPath.includes("/output/")
      );
      const allowed = this.policy.allowedScopes.write.some((scope) =>
        normalizedPath.startsWith(scope) || normalizedPath.includes(scope.replace(/^\//, ""))
      );
      if (!allowed) {
        return {
          allowed: false,
          threatLevel: "BLOCK",
          reason: `Scope Violation: Write access to '${actionPath}' is outside allowed scope. Permitted: ${this.policy.allowedScopes.write.join(", ")}`,
          action,
        };
      }
    }

    return { allowed: true, threatLevel: "PASS", reason: "Path within allowed scope", action };
  }

  _log(verdict) {
    this.status = verdict.threatLevel;
    this.auditLog.push(verdict);
    if (this.auditLog.length > 200) this.auditLog.shift();
  }

  getStatus() {
    return this.status;
  }

  getAuditLog() {
    return this.auditLog;
  }
}

module.exports = Sentinel;
