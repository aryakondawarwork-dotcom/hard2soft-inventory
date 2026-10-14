import fs from 'fs';

const data = JSON.parse(fs.readFileSync('scripts/full_dump.json', 'utf8'));

console.log('=== DAILY MANUFACTURING COLUMNS AND VALUES ===');
const dm = data['DAILY MANUFACTURING '];
const headers = dm[2];
console.log('Headers:', headers);

for (let i = 3; i < dm.length; i++) {
  const row = dm[i];
  if (!row || !row[0]) continue;
  console.log(`Row ${i + 1}: Date=${row[0]}, Batch=${row[1]}, Qty=${row[3]}, SleevesCol5=${row[4]}, RM012Col18=${row[18]}`);
}

console.log('\n=== SALES AND DISPATCH DETAILED CHECK ===');
const sd = data['SALES AND DISPATCH '];
const sdHeaders = sd[3];
console.log('SD Headers:', sdHeaders);

const warrantyOrders = [];
const returnedOrders = [];
const invalidCalculations = [];

for (let i = 4; i < sd.length; i++) {
  const r = sd[i];
  if (!r || !r[2]) continue;
  const orderNo = r[1];
  const date = r[2];
  const orderId = r[3];
  const channel = r[4];
  const custName = r[5];
  const state = r[6];
  const qty = parseFloat(r[7]) || 0;
  const smallBags = parseFloat(r[8]) || 0;
  const bigBags = parseFloat(r[9]) || 0;
  const status = r[10];
  const dispatched = r[11];
  const courier = r[12];
  const totalAmount = parseFloat(r[13]) || 0;
  const taxableAmount = parseFloat(r[14]) || 0;
  const igst = parseFloat(r[15]) || 0;
  const cgst = parseFloat(r[16]) || 0;
  const sgst = parseFloat(r[17]) || 0;

  if (channel && channel.trim() === 'WARRANTY PIECE') {
    warrantyOrders.push({ orderNo, date, orderId, custName, qty, totalAmount });
  }
  if (status && status.trim() === 'RETURNED') {
    returnedOrders.push({ orderNo, date, orderId, custName, qty, status, dispatched });
  }

  // Check GST calculation consistency
  if (totalAmount > 0) {
    const expectedTaxable = Math.round((totalAmount / 1.18) * 100) / 100;
    const diff = Math.abs(expectedTaxable - taxableAmount);
    if (diff > 5) {
      invalidCalculations.push({ orderNo, orderId, totalAmount, taxableAmount, expectedTaxable, diff });
    }
  }
}

console.log(`Warranty Orders (${warrantyOrders.length}):`, warrantyOrders);
console.log(`Returned Orders (${returnedOrders.length}):`, returnedOrders);
console.log(`GST Discrepancy Orders count: ${invalidCalculations.length}`);
if (invalidCalculations.length > 0) {
  console.log('Sample GST discrepancies (first 5):', invalidCalculations.slice(0, 5));
}
