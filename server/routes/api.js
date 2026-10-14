/**
 * Hard2Soft Business Application API Routes
 */

import express from 'express';
import { AuthService } from '../services/authService.js';
import { masterDataStore } from '../services/dataStore.js';

const router = express.Router();
const authService = new AuthService();

// Middleware shortcuts
const requireAuth = authService.authenticateToken.bind(authService);
const requireOwner = authService.requireOwner.bind(authService);

// ================= AUTHENTICATION =================
router.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await authService.login(username, password);
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ================= DASHBOARD =================
router.get('/dashboard', requireAuth, (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dashboard = masterDataStore.getDashboard(req.user, { startDate, endDate });
    res.json(dashboard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= MANUFACTURING =================
router.get('/manufacturing', requireAuth, (req, res) => {
  try {
    const { startDate, endDate, batchNo } = req.query;
    const batches = masterDataStore.getManufacturing(req.user, { startDate, endDate, batchNo });
    res.json(batches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/manufacturing', requireAuth, async (req, res) => {
  try {
    const { batchData, reason } = req.body;
    if (!batchData) {
      return res.status(400).json({ error: 'batchData is required' });
    }
    const saved = await masterDataStore.saveBatch(req.user, batchData, reason);
    res.json({ success: true, batch: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/manufacturing/:batchNo', requireAuth, requireOwner, async (req, res) => {
  try {
    const { batchNo } = req.params;
    const { reason } = req.body || {};
    const deleted = await masterDataStore.deleteBatch(req.user, batchNo, reason || 'Manual batch deletion via UI');
    res.json({ success: true, deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/manufacturing/toggle-restock/:batchNo', requireAuth, requireOwner, async (req, res) => {
  try {
    const { batchNo } = req.params;
    const { reason } = req.body || {};
    const batch = await masterDataStore.toggleBatchRestock(req.user, batchNo, reason || 'Toggled return batch restocking');
    res.json({ success: true, batch });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= SALES & DISPATCH =================
router.get('/sales', requireAuth, (req, res) => {
  try {
    const orders = masterDataStore.getSales(req.user, req.query);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sales', requireAuth, async (req, res) => {
  try {
    const { orderData, reason } = req.body;
    if (!orderData) {
      return res.status(400).json({ error: 'orderData is required' });
    }
    const saved = await masterDataStore.saveSalesOrder(req.user, orderData, reason);
    res.json({ success: true, order: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/sales/:orderId', requireAuth, requireOwner, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body || {};
    const deleted = await masterDataStore.deleteSalesOrder(req.user, orderId, reason || 'Manual sales order deletion via UI');
    res.json({ success: true, deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sales/toggle-return-restock/:orderId', requireAuth, requireOwner, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body || {};
    const order = await masterDataStore.toggleReturnRestock(req.user, orderId, reason || 'Toggled return order restock status');
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sales/approve-return/:orderId', requireAuth, requireOwner, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;
    const order = await masterDataStore.approveReturn(req.user, orderId, reason);
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= RAW MATERIALS & FIFO =================
router.get('/raw-materials', requireAuth, (req, res) => {
  try {
    const materials = masterDataStore.getRawMaterials(req.user);
    res.json(materials);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/purchases', requireAuth, requireOwner, (req, res) => {
  try {
    const purchases = masterDataStore.getPurchases(req.user);
    res.json(purchases);
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/purchases', requireAuth, requireOwner, async (req, res) => {
  try {
    const { purchaseData, reason } = req.body;
    if (!purchaseData) {
      return res.status(400).json({ error: 'purchaseData is required' });
    }
    const saved = await masterDataStore.savePurchase(req.user, purchaseData, reason || 'Purchase order saved via UI');
    res.json({ success: true, purchase: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/purchases/:purchaseId', requireAuth, requireOwner, async (req, res) => {
  try {
    const { purchaseId } = req.params;
    const { reason } = req.body || {};
    const deleted = await masterDataStore.deletePurchase(req.user, purchaseId, reason || 'Purchase order deleted via UI');
    res.json({ success: true, deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= BILL OF MATERIAL =================
router.get('/bom', requireAuth, (req, res) => {
  try {
    const bomVersions = masterDataStore.getBom(req.user);
    res.json(bomVersions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/bom/version', requireAuth, requireOwner, (req, res) => {
  try {
    const { versionData } = req.body;
    if (!versionData) {
      return res.status(400).json({ error: 'versionData is required' });
    }
    const created = masterDataStore.createBomVersion(req.user, versionData);
    res.json({ success: true, version: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= BUSINESS ANALYTICS =================
router.get('/analytics', requireAuth, requireOwner, (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const analytics = masterDataStore.getAnalytics(req.user, { startDate, endDate });
    res.json(analytics);
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

// ================= SYNCHRONIZATION =================
router.get('/sync/status', requireAuth, (req, res) => {
  try {
    const status = masterDataStore.googleSheetsService.getStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sync/now', requireAuth, async (req, res) => {
  try {
    const result = await masterDataStore.syncNow(req.user);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= AUDIT LOGS =================
router.get('/audit', requireAuth, requireOwner, (req, res) => {
  try {
    const logs = masterDataStore.getAuditLogs(req.user, req.query);
    res.json(logs);
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

// ================= BACKUPS =================
router.get('/backups', requireAuth, requireOwner, (req, res) => {
  try {
    const list = masterDataStore.listBackups(req.user);
    res.json(list);
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/backups', requireAuth, requireOwner, (req, res) => {
  try {
    const { label } = req.body;
    const result = masterDataStore.createBackup(req.user, label || 'manual');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/backups/restore', requireAuth, requireOwner, (req, res) => {
  try {
    const { filename, confirmToken } = req.body;
    if (!filename || !confirmToken) {
      return res.status(400).json({ error: 'filename and confirmToken="CONFIRM_RESTORE" are required' });
    }
    const result = masterDataStore.restoreBackup(req.user, filename, confirmToken);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= EXPENSES (OTHER OPERATING COSTS) =================
router.get('/expenses', requireAuth, requireOwner, (req, res) => {
  try {
    const expenses = masterDataStore.getExpenses(req.user, req.query);
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/expenses', requireAuth, requireOwner, async (req, res) => {
  try {
    const { expenseData, reason } = req.body;
    if (!expenseData) {
      return res.status(400).json({ error: 'expenseData object is required' });
    }
    const saved = await masterDataStore.saveExpense(req.user, expenseData, reason);
    res.json({ success: true, expense: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/expenses/:id', requireAuth, requireOwner, async (req, res) => {
  try {
    const deleted = await masterDataStore.deleteExpense(req.user, req.params.id, req.query.reason);
    res.json({ success: true, deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
