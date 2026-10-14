import fs from 'fs';

const data = JSON.parse(fs.readFileSync('scripts/full_dump.json', 'utf8'));
const sd = data['SALES AND DISPATCH '];

const dates = [];
let totalQty = 0;
let totalDispatchedQty = 0;
let totalReturnedQty = 0;
let totalAmountSum = 0;
let totalTaxableSum = 0;

for (let i = 4; i < sd.length; i++) {
  const r = sd[i];
  if (!r || !r[2]) continue;
  dates.push(r[2]);
  const qty = parseFloat(r[7]) || 0;
  const status = (r[10] || '').trim();
  const dispatched = (r[11] || '').trim();
  const total = parseFloat(r[13]) || 0;
  const taxable = parseFloat(r[14]) || 0;

  totalQty += qty;
  if (dispatched === 'YES') {
    totalDispatchedQty += qty;
  }
  if (status === 'RETURNED') {
    totalReturnedQty += qty;
  }
  totalAmountSum += total;
  totalTaxableSum += taxable;
}

console.log('Sample dates:', dates.slice(0, 10));
console.log('Total sales orders:', dates.length);
console.log('Total Qty ordered:', totalQty);
console.log('Total Dispatched Qty:', totalDispatchedQty);
console.log('Total Returned Qty:', totalReturnedQty);
console.log('Net Sold / Shipped Qty:', totalDispatchedQty - totalReturnedQty);
console.log('Total Revenue (GST Inclusive):', totalAmountSum.toFixed(2));
console.log('Total Taxable Amount (Excl. GST):', totalTaxableSum.toFixed(2));
