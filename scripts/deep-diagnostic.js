import fs from 'fs';

const data = JSON.parse(fs.readFileSync('scripts/full_dump.json', 'utf8'));

console.log('=== 1. BILL OF MATERIAL ===');
const bom = data['BILL OF MATERIAL '];
bom.forEach((row, idx) => {
  if (row.length > 0 && row.some(x => x)) {
    console.log(`BOM [${idx + 1}]:`, JSON.stringify(row));
  }
});

console.log('\n=== 2. RAW MATERIAL ===');
const rm = data['RAW MATERIAL '];
rm.forEach((row, idx) => {
  if (row.length > 0 && row.some(x => x)) {
    console.log(`RM [${idx + 1}]:`, JSON.stringify(row));
  }
});

console.log('\n=== 3. PURCHASES ===');
const po = data['PURCHASES'];
po.forEach((row, idx) => {
  if (row.length > 0 && row.some(x => x)) {
    console.log(`PO [${idx + 1}]:`, JSON.stringify(row));
  }
});

console.log('\n=== 4. DAILY MANUFACTURING ===');
const dm = data['DAILY MANUFACTURING '];
dm.forEach((row, idx) => {
  if (row.length > 0 && row.some(x => x)) {
    console.log(`DM [${idx + 1}]:`, JSON.stringify(row.slice(0, 10)), '... cols:', row.length);
  }
});
console.log('DM Headers:', JSON.stringify(dm[2]));

console.log('\n=== 5. SALES AND DISPATCH ===');
const sd = data['SALES AND DISPATCH '];
console.log('SD Row 4 (Headers):', JSON.stringify(sd[3]));
console.log('Total sales rows:', sd.length - 4);
// Inspect unique values in SD columns
const channels = new Set();
const statuses = new Set();
const dispatched = new Set();
const states = new Set();
const types = new Set();

for (let i = 4; i < sd.length; i++) {
  const r = sd[i];
  if (!r || r.length === 0 || !r[2]) continue;
  channels.add(r[4]);
  states.add(r[6]);
  statuses.add(r[10]);
  dispatched.add(r[11]);
  if (r[5] && String(r[5]).includes('WARRANTY')) types.add('WARRANTY: ' + r[5]);
  if (r[4] && String(r[4]).includes('WARRANTY')) types.add('WARRANTY CH: ' + r[4]);
  if (r[10] && String(r[10]).includes('WARRANTY')) types.add('WARRANTY ST: ' + r[10]);
}

console.log('Channels:', Array.from(channels));
console.log('Statuses:', Array.from(statuses));
console.log('Dispatched values:', Array.from(dispatched));
console.log('Warranty sightings:', Array.from(types));

