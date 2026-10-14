import fs from 'fs';

const data = JSON.parse(fs.readFileSync('scripts/full_dump.json', 'utf8'));

// 1. Opening stock
const rmRows = data['RAW MATERIAL '];
const openingStock = {};
const minStock = {};
const names = {};
const units = {};

for (let r = 5; r < 19; r++) {
  const row = rmRows[r];
  if (!row) continue;
  const id = row[0];
  names[id] = row[1];
  units[id] = row[2];
  openingStock[id] = parseFloat(row[3]) || 0;
  minStock[id] = parseFloat(row[4]) || 0;
}

// 2. Purchases
const poRows = data['PURCHASES'];
const purchasesTotal = {};
const poRecords = [];

for (let r = 3; r < poRows.length; r++) {
  const row = poRows[r];
  if (!row || !row[1]) continue;
  const id = row[2];
  const qtyStr = String(row[4] || '');
  const qtyMatch = qtyStr.match(/([\d\.]+)/);
  const qty = qtyMatch ? parseFloat(qtyMatch[1]) : 0;
  purchasesTotal[id] = (purchasesTotal[id] || 0) + qty;
  poRecords.push({
    date: row[0],
    poId: row[1],
    matId: id,
    matName: row[3],
    qty,
    basePrice: parseFloat(row[5]) || 0,
    gstRate: row[6],
    totalAmount: parseFloat(row[10]) || 0,
    invoice: row[11],
    status: row[12]
  });
}

// 3. Daily Manufacturing consumption
const dmRows = data['DAILY MANUFACTURING '];
const headers = dmRows[2];
const consumptionTotal = {};

// Map header index to matId
const colToMatId = {};
for (let c = 7; c < headers.length; c++) {
  const h = headers[c];
  const match = h.match(/R[MO0]{2,3}\d+/i) || h.match(/RM\d+/i);
  let matId = null;
  if (match) {
    let clean = match[0].toUpperCase().replace('RO', 'RM').replace('RMOO', 'RM0');
    // Normalize format to RM001..RM014
    const numMatch = clean.match(/\d+/);
    if (numMatch) {
      const num = parseInt(numMatch[0]);
      clean = 'RM' + String(num).padStart(3, '0');
    }
    matId = clean;
  }
  colToMatId[c] = matId;
}

console.log('Column to MatId Mapping in DM:', colToMatId);

for (let r = 3; r < dmRows.length; r++) {
  const row = dmRows[r];
  if (!row || !row[0]) continue;
  for (let c = 7; c < headers.length; c++) {
    const matId = colToMatId[c];
    if (matId) {
      const val = parseFloat(row[c]) || 0;
      consumptionTotal[matId] = (consumptionTotal[matId] || 0) + val;
    }
  }
}

console.log('\n=== RAW MATERIAL RECONCILIATION SUMMARY ===');
console.log('ID\tName\t\tUnit\tOpening\tPurchased\tConsumed\tCurrent Stock\tMin Stock\tStatus');
for (const id in openingStock) {
  const op = openingStock[id] || 0;
  const pur = purchasesTotal[id] || 0;
  const con = consumptionTotal[id] || 0;
  const cur = op + pur - con;
  const min = minStock[id] || 0;
  const status = cur < 0 ? 'NEGATIVE' : cur < min ? 'LOW STOCK' : 'OK';
  console.log(`${id}\t${(names[id] || '').padEnd(16)}\t${units[id]}\t${op}\t${pur}\t\t${con.toFixed(1)}\t\t${cur.toFixed(1)}\t\t${min}\t\t${status}`);
}
