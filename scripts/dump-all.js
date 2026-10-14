import fs from 'fs';
import xlsx from 'xlsx';

const wb = xlsx.readFile('HARD2SOFT_INVENTORY.xlsx', { cellDates: true, cellFormulas: true });

const fullDump = {};

for (const name of wb.SheetNames) {
  const sheet = wb.Sheets[name];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: false });
  fullDump[name] = rows;
}

fs.writeFileSync('scripts/full_dump.json', JSON.stringify(fullDump, null, 2));

console.log('Dumped full workbook to scripts/full_dump.json');
