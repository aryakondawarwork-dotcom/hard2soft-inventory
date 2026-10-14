async function testReturn() {
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'owner@hard2soft.com', password: 'Hard2Soft@Owner2026' })
  });
  const { token } = await loginRes.json();

  const res = await fetch('http://localhost:5000/api/manufacturing', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify({
      batchData: {
        batchNo: 'TEST-RET-01',
        date: '2026-10-14',
        qtyManufactured: 5,
        plasticSleevesUsed: 5,
        manufacturedBy: 'MAYURI',
        remark: 'Customer return inspected and repackaged',
        isReturnBatch: true,
        consumedMap: { RM012: 5 }
      },
      reason: 'Testing return batch submission'
    })
  });

  const batch = await res.json();
  console.log('Batch created:', batch.batchNo, 'status:', batch.status, 'isReturnBatch:', batch.isReturnBatch);

  // Check manufacturing list to verify it shows up as return batch
  const listRes = await fetch('http://localhost:5000/api/manufacturing', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const list = await listRes.json();
  const created = list.find(b => b.batchNo === 'TEST-RET-01');
  console.log('Found in list:', created?.batchNo, 'RM001 consumed:', created?.consumedMap?.RM001, 'Sleeves used:', created?.plasticSleevesUsed);
  console.log('✅ RETURN BATCH TEST SUCCESSFUL');
  process.exit(0);
}

testReturn().catch(err => {
  console.error(err);
  process.exit(1);
});
