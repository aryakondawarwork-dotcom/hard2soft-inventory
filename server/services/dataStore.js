/**
 * Hard2Soft Master Business Data Store
 * 
 * Central coordinator for all inventory, production, sales, BOM,
 * FIFO costing, analytics, Google Sheets synchronization, and audit records.
 */

import fs from 'fs';
import path from 'path';
import { GoogleSheetsService } from './googleSheetsService.js';
import { FifoEngine, INITIAL_OPENING_STOCK } from './fifoEngine.js';
import { BomEngine, INITIAL_BOM_VERSIONS } from './bomEngine.js';
import { ManufacturingEngine } from './manufacturingEngine.js';
import { SalesEngine } from './salesEngine.js';
import { AnalyticsEngine } from './analyticsEngine.js';
import { DateEngine } from './dateEngine.js';
import { AuditService } from './auditService.js';
import { BackupService } from './backupService.js';

export class DataStore {
  constructor() {
    this.auditService = new AuditService();
    this.backupService = new BackupService(this.auditService);
    this.googleSheetsService = new GoogleSheetsService(this.auditService);

    this.bomEngine = new BomEngine(INITIAL_BOM_VERSIONS);
    this.fifoEngine = new FifoEngine(INITIAL_OPENING_STOCK);
    this.manufacturingEngine = new ManufacturingEngine([], this.bomEngine, this.fifoEngine);
    this.salesEngine = new SalesEngine([]);
    this.analyticsEngine = new AnalyticsEngine(
      this.fifoEngine,
      this.salesEngine,
      this.manufacturingEngine,
      this.bomEngine
    );

    this.isInitialized = false;
  }

  /**
   * Initialize data store from Google Sheet / Verified Snapshot
   */
  async initialize() {
    console.log('[DataStore] Loading business records...');
    await this.googleSheetsService.initClient();
    const data = await this.googleSheetsService.loadAllSheets();

    // 1. Set Purchases
    this.purchases = data.purchases || [];

    // 2. Set Batches
    this.manufacturingEngine.setData(data.batches || []);

    // 3. Set Sales Orders
    this.salesEngine.setData(data.salesOrders || []);

    // 4. Update FIFO Engine with purchases and manufacturing batches
    this.fifoEngine.setData(this.purchases, this.manufacturingEngine.batches);

    // 5. Load Custom Expenses from data/expenses.json
    const expensesFile = path.resolve('data', 'expenses.json');
    let expenses = [];
    if (fs.existsSync(expensesFile)) {
      try {
        expenses = JSON.parse(fs.readFileSync(expensesFile, 'utf8'));
      } catch (e) {
        console.warn('Failed to parse data/expenses.json:', e.message);
      }
    }
    this.analyticsEngine.setCustomExpenses(expenses);

    this.isInitialized = true;
    console.log(`[DataStore] Initialized successfully. Loaded:
  - ${this.purchases.length} Purchase Lots
  - ${this.manufacturingEngine.batches.length} Manufacturing Batches
  - ${this.salesEngine.orders.length} Sales & Dispatch Orders
  - 14 Raw Materials (Valuation: Rs ${this.fifoEngine.getTotalRawMaterialValuation()})
  - Finished Goods Sellable Stock: ${this.analyticsEngine.getFinishedGoodsStock().currentSellableStock} units`);

    return true;
  }

  /**
   * Force full synchronization from Google Sheets
   */
  async syncNow(user = { id: 'system', role: 'owner' }) {
    await this.auditService.acquireLock();
    try {
      await this.initialize();
      this.auditService.record({
        table: 'ALL',
        action: 'MANUAL_SYNC',
        recordId: 'FULL_REFRESH',
        userId: user.id,
        userRole: user.role,
        reason: 'User triggered Manual Sync Now'
      });
      return {
        success: true,
        lastSyncTime: this.googleSheetsService.lastSyncTime,
        status: this.googleSheetsService.getStatus()
      };
    } finally {
      this.auditService.releaseLock();
    }
  }

  /**
   * Recalculate dependent caches after any write
   */
  recalculate() {
    this.fifoEngine.setData(this.purchases, this.manufacturingEngine.batches);
  }

  // ================= DASHBOARD =================
  getDashboard(user, { startDate, endDate }) {
    if (user.role === 'owner') {
      return this.analyticsEngine.getOwnerDashboard(startDate, endDate);
    } else {
      return this.analyticsEngine.getEmployeeDashboard();
    }
  }

  // ================= MANUFACTURING =================
  getManufacturing(user, filter = {}) {
    let list = [...this.manufacturingEngine.batches];
    if (filter.startDate || filter.endDate) {
      list = list.filter(b => DateEngine.isWithinRange(b.date, filter.startDate, filter.endDate));
    }
    if (filter.batchNo) {
      list = list.filter(b => b.batchNo.toLowerCase().includes(filter.batchNo.toLowerCase()));
    }

    return list.map(b => {
      const bom = this.bomEngine.getBomForDate(b.date);
      const variance = this.bomEngine.computeBatchVariance(b.date, b.qtyManufactured, b.consumedMap);
      const costInfo = user.role === 'owner' ? this.fifoEngine.getBatchCost(b.batchNo) : null;

      return {
        ...b,
        bomVersion: bom.name,
        variance,
        costInfo
      };
    });
  }

  async saveBatch(user, batchData, reason = '') {
    await this.auditService.acquireLock();
    try {
      const saved = this.manufacturingEngine.saveBatch(batchData, (auditData) => {
        this.auditService.record({
          ...auditData,
          userId: user.id,
          userRole: user.role,
          reason
        });
      });

      this.recalculate();

      // Write through to Google Sheets if connected
      await this.googleSheetsService.writeRecord('MANUFACTURING', saved, user, reason);
      if (this.googleSheetsService.syncRawMaterialStock) {
        await this.googleSheetsService.syncRawMaterialStock(this.fifoEngine.getMaterialBalances());
      }

      return saved;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async deleteBatch(user, batchNo, reason = '') {
    await this.auditService.acquireLock();
    try {
      const deleted = this.manufacturingEngine.deleteBatch(batchNo, (auditData) => {
        this.auditService.record({
          ...auditData,
          userId: user.id,
          userRole: user.role,
          reason
        });
      });
      this.recalculate();

      // Write-through delete to Google Sheets
      await this.googleSheetsService.deleteRecord('MANUFACTURING', batchNo, user, reason);
      if (this.googleSheetsService.syncRawMaterialStock) {
        await this.googleSheetsService.syncRawMaterialStock(this.fifoEngine.getMaterialBalances());
      }

      return deleted;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async toggleBatchRestock(user, batchNo, reason = '') {
    await this.auditService.acquireLock();
    try {
      const batch = this.manufacturingEngine.toggleBatchRestock(batchNo, (auditData) => {
        this.auditService.record({
          ...auditData,
          userId: user.id,
          userRole: user.role,
          reason
        });
      });
      this.recalculate();
      return batch;
    } finally {
      this.auditService.releaseLock();
    }
  }

  // ================= SALES & DISPATCH =================
  getSales(user, filter = {}) {
    let list = [...this.salesEngine.orders];

    if (filter.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(o => 
        String(o.orderId).toLowerCase().includes(q) ||
        String(o.customerName).toLowerCase().includes(q) ||
        String(o.orderNo).toLowerCase().includes(q)
      );
    }
    if (filter.channel) {
      list = list.filter(o => o.channel.toUpperCase() === filter.channel.toUpperCase());
    }
    if (filter.status) {
      list = list.filter(o => o.status.toUpperCase() === filter.status.toUpperCase());
    }
    if (filter.state) {
      list = list.filter(o => o.state.toUpperCase() === filter.state.toUpperCase());
    }
    if (filter.startDate || filter.endDate) {
      list = list.filter(o => DateEngine.isWithinRange(o.date, filter.startDate, filter.endDate));
    }

    return list;
  }

  async saveSalesOrder(user, orderData, reason = '') {
    await this.auditService.acquireLock();
    try {
      const normalized = this.salesEngine.normalizeOrder(orderData, this.salesEngine.orders.length + 1);
      const existingIdx = this.salesEngine.orders.findIndex(o => o.orderId === normalized.orderId);

      let prev = null;
      if (existingIdx >= 0) {
        prev = JSON.parse(JSON.stringify(this.salesEngine.orders[existingIdx]));
        this.salesEngine.orders[existingIdx] = normalized;
      } else {
        this.salesEngine.orders.unshift(normalized);
      }

      this.auditService.record({
        table: 'SALES AND DISPATCH',
        action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
        recordId: normalized.orderId,
        previousValues: prev,
        newValues: normalized,
        userId: user.id,
        userRole: user.role,
        reason
      });

      this.recalculate();

      // Write through to Google Sheets
      await this.googleSheetsService.writeRecord('SALES', normalized, user, reason);

      return normalized;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async deleteSalesOrder(user, orderId, reason = '') {
    await this.auditService.acquireLock();
    try {
      const deleted = this.salesEngine.deleteOrder(orderId, (auditData) => {
        this.auditService.record({
          ...auditData,
          userId: user.id,
          userRole: user.role,
          reason
        });
      });
      this.recalculate();

      // Write-through delete to Google Sheets
      await this.googleSheetsService.deleteRecord('SALES', orderId, user, reason);

      return deleted;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async toggleReturnRestock(user, orderId, reason = '') {
    if (user.role !== 'owner') {
      throw new Error('Only the owner can toggle return restocking status');
    }
    await this.auditService.acquireLock();
    try {
      const order = this.salesEngine.toggleReturnRestock(orderId, (auditData) => {
        this.auditService.record({
          ...auditData,
          userId: user.id,
          userRole: user.role,
          reason
        });
      });
      this.recalculate();
      return order;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async approveReturn(user, orderId, reason = '') {
    if (user.role !== 'owner') {
      throw new Error('Only the owner can approve returned stock for restocking');
    }
    await this.auditService.acquireLock();
    try {
      const order = this.salesEngine.approveReturnRestock(orderId, (auditData) => {
        this.auditService.record({
          ...auditData,
          userId: user.id,
          userRole: user.role,
          reason
        });
      });
      this.recalculate();
      return order;
    } finally {
      this.auditService.releaseLock();
    }
  }

  // ================= RAW MATERIALS & FIFO =================
  getRawMaterials(user) {
    const balances = this.fifoEngine.getMaterialBalances();
    const result = Object.values(balances);

    // If employee, strip confidential pricing & valuation
    if (user.role !== 'owner') {
      return result.map(m => {
        const { latestUnitPrice, valuation, activeLots, ...rest } = m;
        return rest;
      });
    }

    return result;
  }

  getPurchases(user) {
    if (user.role !== 'owner') {
      throw new Error('Restricted: Employee account cannot access purchase records');
    }
    return this.purchases;
  }

  async savePurchase(user, purchaseData, reason = '') {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only the owner can create or edit purchase orders');
    }
    await this.auditService.acquireLock();
    try {
      const purchaseId = String(purchaseData.purchaseId || `PO-${String(this.purchases.length + 1).padStart(3, '0')}`).trim();
      const existingIdx = this.purchases.findIndex(p => p.purchaseId === purchaseId);
      
      const normalizedPurchase = {
        date: purchaseData.date || '2026-08-01',
        purchaseId,
        matId: purchaseData.matId || 'RM001',
        matName: purchaseData.matName || '',
        quantityPurchased: purchaseData.quantityPurchased || `${purchaseData.qty || 0}`,
        qty: parseFloat(purchaseData.qty || purchaseData.quantityPurchased) || 0,
        basePrice: parseFloat(purchaseData.basePrice) || 0,
        gstRate: purchaseData.gstRate || '18%',
        igst: parseFloat(purchaseData.igst) || 0,
        cgst: parseFloat(purchaseData.cgst) || 0,
        sgst: parseFloat(purchaseData.sgst) || 0,
        totalAmount: parseFloat(purchaseData.totalAmount) || (parseFloat(purchaseData.basePrice) * (parseFloat(purchaseData.qty) || 1) * 1.18),
        invoice: purchaseData.invoice || '-',
        status: purchaseData.status || 'RECIEVED'
      };

      let prev = null;
      if (existingIdx >= 0) {
        prev = JSON.parse(JSON.stringify(this.purchases[existingIdx]));
        this.purchases[existingIdx] = normalizedPurchase;
      } else {
        this.purchases.push(normalizedPurchase);
      }

      this.auditService.record({
        table: 'PURCHASES',
        action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
        recordId: purchaseId,
        previousValues: prev,
        newValues: normalizedPurchase,
        userId: user.id,
        userRole: user.role,
        reason
      });

      this.fifoEngine.setData(this.purchases, this.manufacturingEngine.batches);
      this.recalculate();

      // Write through to Google Sheets
      await this.googleSheetsService.writeRecord('PURCHASES', normalizedPurchase, user, reason);
      if (this.googleSheetsService.syncRawMaterialStock) {
        await this.googleSheetsService.syncRawMaterialStock(this.fifoEngine.getMaterialBalances());
      }

      return normalizedPurchase;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async deletePurchase(user, purchaseId, reason = '') {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only the owner can delete purchase orders');
    }
    await this.auditService.acquireLock();
    try {
      const idx = this.purchases.findIndex(p => p.purchaseId === purchaseId);
      if (idx < 0) {
        throw new Error(`Purchase ${purchaseId} not found`);
      }
      const deleted = this.purchases.splice(idx, 1)[0];

      this.auditService.record({
        table: 'PURCHASES',
        action: 'DELETE',
        recordId: purchaseId,
        previousValues: deleted,
        userId: user.id,
        userRole: user.role,
        reason
      });

      this.fifoEngine.setData(this.purchases, this.manufacturingEngine.batches);
      this.recalculate();

      // Write-through delete to Google Sheets
      await this.googleSheetsService.deleteRecord('PURCHASES', purchaseId, user, reason);
      if (this.googleSheetsService.syncRawMaterialStock) {
        await this.googleSheetsService.syncRawMaterialStock(this.fifoEngine.getMaterialBalances());
      }

      return deleted;
    } finally {
      this.auditService.releaseLock();
    }
  }

  // ================= BILL OF MATERIAL =================
  getBom(user) {
    const versions = this.bomEngine.getVersions();
    if (user.role !== 'owner') {
      // Strip purchase prices for employee
      return versions.map(v => ({
        ...v,
        materials: v.materials.map(m => {
          const { stdPrice, ...rest } = m;
          return rest;
        })
      }));
    }
    return versions;
  }

  createBomVersion(user, bomData) {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only the owner can modify the Bill of Material');
    }
    return this.bomEngine.createVersion(bomData, (auditData) => {
      this.auditService.record({
        ...auditData,
        userId: user.id,
        userRole: user.role
      });
    });
  }

  // ================= BUSINESS ANALYTICS & EXPENSES =================
  getAnalytics(user, { startDate, endDate }) {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Restricted financial analytics are for Owner only');
    }
    return this.analyticsEngine.getOwnerDashboard(startDate, endDate);
  }

  saveExpensesToFile() {
    try {
      const dir = path.resolve('data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const expensesFile = path.join(dir, 'expenses.json');
      fs.writeFileSync(expensesFile, JSON.stringify(this.analyticsEngine.customExpenses, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to persist expenses to data/expenses.json:', e);
    }
  }

  getExpenses(user, filter = {}) {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only the owner can view operating expense records');
    }
    return this.analyticsEngine.getExpenses(filter);
  }

  async saveExpense(user, expenseData, reason = '') {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only the owner can enter or edit operating expenses');
    }
    await this.auditService.acquireLock();
    try {
      const isEdit = Boolean(expenseData.id && this.analyticsEngine.customExpenses.some(e => e.id === expenseData.id));
      const saved = this.analyticsEngine.addOrUpdateExpense(expenseData);
      this.saveExpensesToFile();

      this.auditService.record({
        table: 'EXPENSES',
        action: isEdit ? 'UPDATE' : 'CREATE',
        recordId: saved.id,
        newValues: saved,
        userId: user.id,
        userRole: user.role,
        reason: reason || (isEdit ? `Updated expense ${saved.id}` : `Created expense ${saved.id}`)
      });

      return saved;
    } finally {
      this.auditService.releaseLock();
    }
  }

  async deleteExpense(user, expenseId, reason = '') {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only the owner can delete operating expenses');
    }
    await this.auditService.acquireLock();
    try {
      const deleted = this.analyticsEngine.deleteExpense(expenseId);
      this.saveExpensesToFile();

      this.auditService.record({
        table: 'EXPENSES',
        action: 'DELETE',
        recordId: expenseId,
        previousValues: deleted,
        userId: user.id,
        userRole: user.role,
        reason: reason || `Deleted expense ${expenseId}`
      });

      return deleted;
    } finally {
      this.auditService.releaseLock();
    }
  }

  // ================= AUDIT LOGS =================
  getAuditLogs(user, query) {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Restricted audit logs are for Owner only');
    }
    return this.auditService.query(query);
  }

  // ================= BACKUPS =================
  createBackup(user, label) {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only owner can create backups');
    }
    const payload = {
      purchases: this.purchases,
      batches: this.manufacturingEngine.batches,
      salesOrders: this.salesEngine.orders,
      bomVersions: this.bomEngine.getVersions(),
      customExpenses: this.analyticsEngine.customExpenses,
      auditLogs: this.auditService.logs.slice(0, 500)
    };
    return this.backupService.createBackup(payload, label, user);
  }

  listBackups(user) {
    if (user.role !== 'owner') {
      throw new Error('Forbidden: Only owner can view backups');
    }
    return this.backupService.listBackups();
  }

  restoreBackup(user, filename, confirmToken) {
    const res = this.backupService.restoreBackup(filename, confirmToken, user);
    if (res.data) {
      if (res.data.purchases) this.purchases = res.data.purchases;
      if (res.data.batches) this.manufacturingEngine.setData(res.data.batches);
      if (res.data.salesOrders) this.salesEngine.setData(res.data.salesOrders);
      if (res.data.bomVersions) this.bomEngine = new BomEngine(res.data.bomVersions);
      this.recalculate();
    }
    return res;
  }
}

export const masterDataStore = new DataStore();
