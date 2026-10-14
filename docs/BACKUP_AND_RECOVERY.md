# Hard2Soft Backup & Disaster Recovery Guide

## 1. Overview
Hard2Soft provides point-in-time disaster recovery snapshots containing:
- Complete purchase lot records and inward dates
- Manufacturing batch histories and actual consumption
- Sales and dispatch orders with full GST breakdowns
- Versioned Bill of Materials (Table 1 & Table 2)
- Opening stock baselines and minimum stock configurations
- Complete audit trails

All backups are stored in the server's `backups/` directory in structured JSON format.

---

## 2. Creating a Backup

### Via Web Interface (Owner Only):
1. Navigate to **Backups & Recovery** in the sidebar.
2. Click **+ Create Backup Snapshot**.
3. Enter an optional label (e.g. `pre-inventory-audit` or `daily-2026-10-14`).
4. The system immediately writes a timestamped snapshot file `backups/hard2soft_backup_<label>_<timestamp>.json` and logs the action in the audit trail.

### Via API / CLI:
```bash
curl -X POST http://localhost:5000/api/backups \
  -H "Authorization: Bearer <OWNER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"label": "automated_daily"}'
```

---

## 3. Restoring a Backup (Owner Confirmation Required)

To prevent accidental data loss or unauthorized overwrites:
1. Restoration is strictly restricted to the **Owner** account.
2. The user must supply an explicit safety confirmation token: `CONFIRM_RESTORE`.
3. An audit trail entry is permanently logged with the timestamp and restorer identity.
4. All in-memory engines and FIFO queues are automatically recalculated upon restoration.

### Step-by-Step Restoration Procedure:
1. In the Web UI, open the **Backups & Recovery** section.
2. Locate the dated backup you wish to restore.
3. Click **Restore...**.
4. A warning modal prompts:
   > *"Restoring will overwrite current live records with the snapshot state. Type CONFIRM_RESTORE to proceed."*
5. Type `CONFIRM_RESTORE` and submit.
6. The application restores all records and updates the finished goods and raw material balances.
