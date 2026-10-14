/**
 * Hard2Soft Backups & Recovery Service
 * 
 * Creates dated business snapshots including all records, BOM versions,
 * audit trails, and configuration.
 * Restricts restoration to owner with explicit confirmation.
 */

import fs from 'fs';
import path from 'path';

const BACKUP_DIR = path.resolve('backups');

export class BackupService {
  constructor(auditService = null) {
    this.auditService = auditService;
    this.init();
  }

  init() {
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
  }

  /**
   * List all available backups
   */
  listBackups() {
    const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json'));
    return files.map(file => {
      const filePath = path.join(BACKUP_DIR, file);
      const stat = fs.statSync(filePath);
      return {
        filename: file,
        sizeBytes: stat.size,
        createdAt: stat.birthtime.toISOString()
      };
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /**
   * Create a new backup snapshot
   */
  createBackup(dataPayload, label = 'manual', user = { id: 'owner', role: 'owner' }) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `hard2soft_backup_${label}_${timestamp}.json`;
    const filePath = path.join(BACKUP_DIR, filename);

    const snapshot = {
      backupId: `BKP-${Date.now()}`,
      createdAt: new Date().toISOString(),
      label,
      createdBy: user.id,
      data: dataPayload
    };

    fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2));

    if (this.auditService) {
      this.auditService.record({
        table: 'SYSTEM_BACKUPS',
        action: 'CREATE_BACKUP',
        recordId: filename,
        userId: user.id,
        userRole: user.role,
        reason: `Backup created: ${label}`
      });
    }

    return {
      success: true,
      filename,
      filePath,
      createdAt: snapshot.createdAt
    };
  }

  /**
   * Preview a backup before restoring
   */
  previewBackup(filename) {
    const filePath = path.join(BACKUP_DIR, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Backup file not found: ${filename}`);
    }

    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      backupId: content.backupId,
      createdAt: content.createdAt,
      label: content.label,
      recordCounts: {
        purchases: content.data.purchases ? content.data.purchases.length : 0,
        batches: content.data.batches ? content.data.batches.length : 0,
        salesOrders: content.data.salesOrders ? content.data.salesOrders.length : 0,
        bomVersions: content.data.bomVersions ? content.data.bomVersions.length : 0,
        auditLogs: content.data.auditLogs ? content.data.auditLogs.length : 0
      }
    };
  }

  /**
   * Restore a backup (Owner only, requires confirmation)
   */
  restoreBackup(filename, confirmToken, user = { id: 'owner', role: 'owner' }) {
    if (user.role !== 'owner') {
      throw new Error('Only the owner can restore backups');
    }
    if (confirmToken !== 'CONFIRM_RESTORE') {
      throw new Error('Explicit confirmation token "CONFIRM_RESTORE" is required');
    }

    const filePath = path.join(BACKUP_DIR, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Backup file not found: ${filename}`);
    }

    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    if (this.auditService) {
      this.auditService.record({
        table: 'SYSTEM_BACKUPS',
        action: 'RESTORE_BACKUP',
        recordId: filename,
        userId: user.id,
        userRole: user.role,
        reason: `System restored from backup: ${filename}`
      });
    }

    return {
      success: true,
      restoredAt: new Date().toISOString(),
      backupDetails: {
        backupId: content.backupId,
        createdAt: content.createdAt,
        label: content.label
      },
      data: content.data
    };
  }
}
