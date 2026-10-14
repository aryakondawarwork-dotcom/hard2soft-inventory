import assert from 'assert';

async function testLiveApi() {
  console.log('Testing Live HTTP API on http://127.0.0.1:5000...');

  // 1. Login as Owner
  const loginRes = await fetch('http://127.0.0.1:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'owner@hard2soft.com', password: 'Hard2Soft@Owner2026' })
  });
  const loginText = await loginRes.text();
  console.log('Login Response Status:', loginRes.status, 'Body:', loginText);
  const loginData = JSON.parse(loginText);
  assert(loginData.token, 'Must return JWT token');
  assert.strictEqual(loginData.user.role, 'owner');
  const ownerToken = loginData.token;
  console.log('✅ Owner Login: Success');

  // 2. Fetch Dashboard as Owner
  const dashRes = await fetch('http://127.0.0.1:5000/api/dashboard', {
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const dashData = await dashRes.json();
  assert.strictEqual(dashData.role, 'owner');
  assert.strictEqual(dashData.inventory.sellableFinishedGoodsStock, 170);
  assert(dashData.financials.revenueExclGst > 400000);
  console.log('✅ Owner Dashboard: Success (FG Stock: 170 units, Revenue Excl GST: ₹' + dashData.financials.revenueExclGst + ')');

  // 3. Login as Employee
  const empLoginRes = await fetch('http://127.0.0.1:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'employee@hard2soft.com', password: 'Hard2Soft@Staff2026' })
  });
  const empLoginData = await empLoginRes.json();
  const empToken = empLoginData.token;
  assert.strictEqual(empLoginData.user.role, 'employee');
  console.log('✅ Employee Login: Success');

  // 4. Fetch Dashboard as Employee (Must be operational only)
  const empDashRes = await fetch('http://127.0.0.1:5000/api/dashboard', {
    headers: { 'Authorization': `Bearer ${empToken}` }
  });
  const empDashData = await empDashRes.json();
  assert.strictEqual(empDashData.role, 'employee');
  assert.strictEqual(empDashData.financials, undefined, 'Employee must not see financials');
  assert.strictEqual(empDashData.operationalStock.sellableFinishedGoodsStock, 170);
  console.log('✅ Employee Dashboard: Success (Confidential financials hidden, 170 FG Stock)');

  // 5. Test Employee restriction on Purchases
  const empPoRes = await fetch('http://127.0.0.1:5000/api/purchases', {
    headers: { 'Authorization': `Bearer ${empToken}` }
  });
  assert.strictEqual(empPoRes.status, 403, 'Employee must receive 403 Forbidden on purchases');
  console.log('✅ Employee Purchase Restriction: Success (403 Forbidden)');

  // 6. Test Live Sales Orders List
  const salesRes = await fetch('http://127.0.0.1:5000/api/sales', {
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const salesOrders = await salesRes.json();
  assert(salesOrders.length >= 110, 'Must return 110 sales orders');
  console.log(`✅ Live Sales Orders: Success (${salesOrders.length} orders loaded)`);

  // 7. Test Live Manufacturing Batches List
  const mfgRes = await fetch('http://127.0.0.1:5000/api/manufacturing', {
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const mfgBatches = await mfgRes.json();
  assert(mfgBatches.length >= 20, 'Must return 20 manufacturing batches');
  console.log(`✅ Live Manufacturing Batches: Success (${mfgBatches.length} batches loaded)`);

  // 8. Test Live Raw Materials List
  const rmRes = await fetch('http://127.0.0.1:5000/api/raw-materials', {
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const rawMaterials = await rmRes.json();
  assert.strictEqual(rawMaterials.length, 14, 'Must return 14 raw materials');
  console.log('✅ Live Raw Materials: Success (14 materials reconciled)');

  // 9. Test Live Return Batch Creation (Zero raw material consumption)
  const returnBatchRes = await fetch('http://127.0.0.1:5000/api/manufacturing', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ownerToken}`
    },
    body: JSON.stringify({
      batchData: {
        batchNo: 'TEST-RET-API-01',
        date: '2026-10-14',
        qtyManufactured: 5,
        plasticSleevesUsed: 5,
        manufacturedBy: 'MAYURI',
        remark: 'Customer return inspected and repackaged',
        isReturnBatch: true,
        consumedMap: { RM012: 5 }
      },
      reason: 'Automated test for return batch creation'
    })
  });
  const returnBatchData = await returnBatchRes.json();
  assert(returnBatchData.success, 'Return batch creation must succeed');
  assert.strictEqual(returnBatchData.batch.isReturnBatch, true, 'Must be marked as isReturnBatch: true');
  assert.strictEqual(returnBatchData.batch.status, 'QUARANTINED_RETURN', 'Must have status QUARANTINED_RETURN');
  assert.strictEqual(returnBatchData.batch.consumedMap.RM001, 0, 'RM001 must be 0 for return batch');
  assert.strictEqual(returnBatchData.batch.plasticSleevesUsed, 5, 'Plastic sleeves must be 5');
  console.log('✅ Live Return Batch Creation: Success (Quarantined, Zero RM001, 5 sleeves)');

  // 10. Test Live Toggle Return Batch Restock
  const toggleBatchRes = await fetch('http://127.0.0.1:5000/api/manufacturing/toggle-restock/TEST-RET-API-01', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const toggleBatchData = await toggleBatchRes.json();
  assert(toggleBatchData.success, 'Toggle batch restock must succeed');
  assert.strictEqual(toggleBatchData.batch.isRestocked, true, 'Batch should now be restocked');
  console.log('✅ Live Toggle Batch Restock: Success (Restocked into FG)');

  // 11. Test Live Delete Manufacturing Batch
  const deleteBatchRes = await fetch('http://127.0.0.1:5000/api/manufacturing/TEST-RET-API-01', {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const deleteBatchData = await deleteBatchRes.json();
  assert(deleteBatchData.success, 'Delete batch must succeed');
  console.log('✅ Live Delete Batch: Success');

  // 12. Test Live Sales Order Create, Toggle Restock & Delete
  const createOrderRes = await fetch('http://127.0.0.1:5000/api/sales', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ownerToken}`
    },
    body: JSON.stringify({
      orderData: {
        orderId: '#TEST-LIVE-ORDER-99',
        date: '2026-10-14',
        channel: 'SHOPIFY',
        customerName: 'Test Customer',
        state: 'DELHI',
        qty: 1,
        smallBags: 1,
        bigBags: 0,
        dispatched: 'YES',
        totalAmount: 3699,
        status: 'RETURNED'
      },
      reason: 'Automated live test'
    })
  });
  const createOrderData = await createOrderRes.json();
  assert(createOrderData.success, 'Order create must succeed');

  const toggleOrderRes = await fetch('http://127.0.0.1:5000/api/sales/toggle-return-restock/%23TEST-LIVE-ORDER-99', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const toggleOrderData = await toggleOrderRes.json();
  assert(toggleOrderData.success, 'Toggle return restock must succeed');

  const deleteOrderRes = await fetch('http://127.0.0.1:5000/api/sales/%23TEST-LIVE-ORDER-99', {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const deleteOrderData = await deleteOrderRes.json();
  assert(deleteOrderData.success, 'Delete order must succeed');
  console.log('✅ Live Sales Order CRUD & Return Toggle: Success');

  // 13. Test Live Purchase Order Create & Delete
  const createPoRes = await fetch('http://127.0.0.1:5000/api/purchases', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ownerToken}`
    },
    body: JSON.stringify({
      purchaseData: {
        purchaseId: 'PO-TEST-99',
        date: '2026-10-14',
        matId: 'RM001',
        matName: 'ANTI-SCALANT BALLS',
        quantityPurchased: '50 kg',
        basePrice: 55,
        gstRate: '18%',
        totalAmount: 3245,
        invoice: 'INV-TEST-99',
        status: 'RECIEVED'
      },
      reason: 'Automated test purchase'
    })
  });
  const createPoData = await createPoRes.json();
  assert(createPoData.success, 'Create purchase order must succeed');

  const deletePoRes = await fetch('http://127.0.0.1:5000/api/purchases/PO-TEST-99', {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${ownerToken}` }
  });
  const deletePoData = await deletePoRes.json();
  assert(deletePoData.success, 'Delete purchase order must succeed');
  console.log('✅ Live Purchase Order CRUD: Success');

  console.log('\n🎉 ALL LIVE API TESTS PASSED SUCCESSFULLY!');
  process.exit(0);
}

try {
  await testLiveApi();
} catch (err) {
  console.error('Test error:', err);
  process.exit(1);
}
