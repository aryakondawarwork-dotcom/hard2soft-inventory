# Hard2Soft Inventory & Operations Business Application

A complete, professional, reliable full-stack internal business application for **Hard2Soft**, integrating with the official Google Sheet database (`1odFVMNJ1C6JDqHdfAguTPpx_HZL3WAMuC_CAkW7NaTA`).

---

## 🌟 Key Features

1. **Two-Way Google Sheets Synchronization:**
   - Detects external changes made directly in Google Sheets.
   - Saves new records and edits with read-back verification.
   - Background polling every 5 seconds + manual **Sync Now** button.
   - Concurrency locking with Last-Save-Wins and complete audit trail.
   - Operates in **Verified Snapshot Mode** automatically when Google credentials are not yet supplied, guaranteeing offline resilience with zero data fabrication.

2. **Role-Based Security & Permissions:**
   - **Main / Owner:** Full access to financial analytics, recognized revenue excl. GST, COGS, net profit margins, supplier purchase prices, BOM editing, and backup restoration.
   - **Employee:** Operational dashboard, today's manufacturing & sales, raw material stock levels with reorder warnings. **Confidential supplier prices and profit margins are strictly forbidden and stripped at the backend API level.**

3. **Deterministic FIFO Inventory & Costing Engine:**
   - Strict First-In-First-Out allocation across purchase lots for all 14 raw materials.
   - Chronological recalculation when historical batches or purchase prices change.
   - Real-time stock valuation and low-stock reorder alerts.

4. **Sales & Dispatch Management:**
   - Finished goods deduction occurs **only when `Dispatched = YES`**.
   - Partial dispatch is strictly prevented.
   - **Warranty Replacement Pieces:** Tracked as separate free replacements (`₹0` revenue), excluded from paid sales analytics, and deducted from finished goods stock upon dispatch.
   - **Returns & Inspection Quarantine:** Returned orders retain original dispatch history and enter quarantine until the Owner approves restocking.
   - **Automated 18% GST Engine:** Exact tax breakdown between Maharashtra intra-state (CGST 9% + SGST 9%) and Interstate (IGST 18%).
   - Courier bag tracking (Small @ ₹5, Big @ ₹10).

5. **Daily Manufacturing & BOM Versioning:**
   - Tracks actual physical consumption for all 14 raw materials alongside standard BOM expectations.
   - **Versioned BOMs:** Table 1 (`01.08.2026 - 27.08.2026`) and Table 2 (`28.08.2026 - Ongoing`).
   - Prevents double-deduction of plastic sleeves by establishing `PLASTIC SLEEVES USED` as authoritative.
   - Quarantines ambiguous `RETURN BATCH` records from inflating production output.

6. **Centralized Date Engine:**
   - Parses mixed Indian business date formats (`01.08.2026`, `03-Aug-2026`, `2026-08-01`, Excel serial numbers) and normalizes to `YYYY-MM-DD`.

7. **Audit Trail & Point-in-Time Backups:**
   - Logs every create, update, delete, restock, or sync event with timestamps, user IDs, previous values, and new values.
   - Owner-only backup creation and disaster recovery restoration with confirmation protection.

---

## 🚀 Quick Start Instructions

### Prerequisites
- Node.js `v20+` or `v24+` installed.

### 1. Start Application
```powershell
# In project root (d:\BABLI)
npm start
```

### 2. Access Web Interface
Open your browser to:
👉 **`http://localhost:5000`**

### 3. Pre-configured Accounts
- **Main / Owner:**
  - Username: `owner@hard2soft.com`
  - Password: `Hard2Soft@Owner2026`
- **Employee:**
  - Username: `employee@hard2soft.com`
  - Password: `Hard2Soft@Staff2026`

*You can instantly toggle between roles using the user badge icon in the application sidebar.*

---

## 🧪 Running Automated Tests

Run the complete 24-scenario acceptance test suite:
```powershell
npm test
```
Or directly:
```powershell
node server/tests/acceptance.test.js
```
All 24 required test scenarios run in ~4 seconds with 100% assertions passing.

To test live HTTP API endpoints over the network:
```powershell
node scripts/test-live-api.js
```

---

## 📁 Project Architecture

```
d:\BABLI/
├── package.json                 # Project dependencies & scripts
├── HARD2SOFT_INVENTORY.xlsx     # Verified live Google Sheet snapshot
├── .env.example                 # Environment configuration sample
├── public/                      # Responsive Web Application UI
│   ├── index.html               # Main Single-Page App container
│   └── app.js                   # Client frontend controllers & Chart.js logic
├── server/                      # Backend Core
│   ├── index.js                 # Express server & 5-second sync poller
│   ├── routes/
│   │   └── api.js               # REST API endpoints with role middleware
│   ├── services/
│   │   ├── dateEngine.js        # Centralized Date parser & validator
│   │   ├── googleSheetsService.js # Google Sheets v4 API & snapshot sync
│   │   ├── fifoEngine.js        # Deterministic FIFO inventory & costing
│   │   ├── bomEngine.js         # Versioned BOMs & variance analysis
│   │   ├── salesEngine.js       # Sales, GST, dispatch & returns
│   │   ├── manufacturingEngine.js # Production batches & sleeve logic
│   │   ├── analyticsEngine.js   # Financial metrics, COGS & margins
│   │   ├── authService.js       # JWT & bcrypt role-based security
│   │   ├── auditService.js      # Concurrency locking & audit log
│   │   ├── backupService.js     # Disaster recovery & point-in-time restore
│   │   └── dataStore.js         # Master business state coordinator
│   └── tests/
│       └── acceptance.test.js   # 24-scenario automated test suite
├── docs/                        # Complete Business Documentation
│   ├── COLUMN_MAPPING.md        # Sheet-to-website column mapping
│   ├── GOOGLE_AUTH_SETUP.md     # Google Cloud API & Service Account guide
│   ├── DATA_MIGRATION_REPORT.md # Integrity findings & discrepancy audit
│   └── BACKUP_AND_RECOVERY.md   # Backup procedures & disaster recovery
└── backups/                     # Dated snapshot files
```

---

## 🔒 Google Sheets Synchronization

The application comes pre-configured with the owner's spreadsheet ID: `1odFVMNJ1C6JDqHdfAguTPpx_HZL3WAMuC_CAkW7NaTA`.

Detailed instructions for attaching your Google Service Account key or Google Apps Script Webhook are available in:
👉 [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md)
