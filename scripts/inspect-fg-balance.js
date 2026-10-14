import fs from 'fs';

const data = JSON.parse(fs.readFileSync('scripts/full_dump.json', 'utf8'));
const dm = data['DAILY MANUFACTURING '];

let totalProd = 0;
let returnBatchQty = 0;
let regularProd = 0;

for (let r = 3; r < dm.length; r++) {
  const row = dm[r];
  if (!row || !row[0]) continue;
  const batch = (row[1] || '').trim();
  const qty = parseFloat(row[3]) || 0;
  totalProd += qty;
  if (batch === 'RETURN BATCH') {
    returnBatchQty += qty;
  } else {
    regularProd += qty;
  }
}

console.log('Total manufacturing rows qty (including return batch):', totalProd);
console.log('Regular batches manufacturing qty:', regularProd);
console.log('RETURN BATCH qty:', returnBatchQty);

console.log('\nFinished Goods Stock Calculation:');
console.log('Opening FG stock (31.07.2026): 59 units');
console.log('Regular manufactured: +', regularProd);
console.log('Dispatched units: -138');
console.log('Returned units (if inspected & restockable): +10');
console.log('Calculated FG Stock without RETURN BATCH = 59 +', regularProd, '- 138 =', 59 + regularProd - 138);
console.log('Calculated FG Stock with RETURN BATCH treated as production = 59 +', totalProd, '- 138 =', 59 + totalProd - 138);
console.log('Calculated FG Stock if returns (10) are restored =', 59 + regularProd - 138 + 10);
