/**
 * Hard2Soft Audit Trail Service
 * 
 * Records every write, update, deletion, return approval, or sync event.
 * Preserves previous and new values with user identity, timestamp, and optional reason.
 * Provides concurrency control via transaction locking.
 */

import fs from 'fs';
import path from 'path';

const AUDIT_FILE = path.resolve('data', 'audit_log.json');

export class AuditService {
  constructor() {
    this.logs = [];
    this.isLocked = false;
    this.init();
  }

  init() {
    try {
      const dir = path.dirname(AUDIT_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(AUDIT_FILE)) {
        const raw = fs.readFileSync(AUDIT_FILE, 'utf8');
        this.logs = JSON.parse(raw);
      } else {
        this.logs = [];
        this.saveToFile();
      }
    } catch (err) {
      console.error('Failed to initialize audit file:', err);
      this.logs = [];
    }
  }

  saveToFile() {
    try {
      fs.writeFileSync(AUDIT_FILE, JSON.stringify(this.logs, null, 2));
    } catch (err) {
      console.error('Failed to write audit log:', err);
    }
  }

  /**
   * Acquire a transaction lock for atomic updates
   */
  async acquireLock(timeoutMs = 5000) {
    const startTime = Date.now();
    while (this.isLocked) {
      if (Date.now() - startTime > timeoutMs) {
        throw new Error('Transaction lock timeout: another update is in progress');
      }
      await new Promise(r => setTimeout(r, 50));
    }
    this.isLocked = true;
  }

  /**
   * Release transaction lock
   */
  releaseLock() {
    this.isLocked = false;
  }

  /**
   * Log an audit event
   */
  record({ table, action, recordId, previousValues = null, newValues = null, userId = 'system', userRole = 'system', reason = '' }) {
    const entry = {
      auditId: `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      table,
      action,
      recordId: String(recordId),
      userId,
      userRole,
      reason: reason || '',
      previousValues: previousValues ? JSON.parse(JSON.stringify(previousValues)) : null,
      newValues: newValues ? JSON.parse(JSON.stringify(newValues)) : null
    };

    this.logs.unshift(entry); // newest first
    // Keep last 5000 entries
    if (this.logs.length > 5000) {
      this.logs = this.logs.slice(0, 5000);
    }
    this.saveToFile();
    return entry;
  }

  /**
   * Query audit logs
   */
  query({ table, recordId, userId, limit = 100 }) {
    let result = [...this.logs];
    if (table) result = result.filter(l => l.table === table);
    if (recordId) result = result.filter(l => l.recordId === String(recordId));
    if (userId) result = result.filter(l => l.userId === userId);
    return result.slice(0, limit);
  }
}
