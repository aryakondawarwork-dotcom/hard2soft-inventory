import fs from 'fs';

const data = JSON.parse(fs.readFileSync('scripts/full_dump.json', 'utf8'));
const dm = data['DAILY MANUFACTURING '];
const headers = dm[2];

for (let r = 3; r < dm.length; r++) {
  const row = dm[r];
  if (!row || !row[0]) continue;
  console.log(`\n--- BATCH: ${row[1]} (${row[0]}) ---`);
  headers.forEach((h, idx) => {
    console.log(`  ${h}: ${row[idx]}`);
  });
}
