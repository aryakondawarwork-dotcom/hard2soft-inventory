import xlsx from 'xlsx';

const wb = xlsx.readFile('HARD2SOFT_INVENTORY.xlsx', { cellDates: true });

for (const name of wb.SheetNames) {
  console.log(`\n========================================`);
  console.log(`SHEET: "${name}"`);
  const sheet = wb.Sheets[name];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  console.log(`Total rows: ${rows.length}`);
  
  // Find non-empty rows
  const nonEmptyRows = rows.map((r, i) => ({ i, r })).filter(x => x.r && x.r.length > 0 && x.r.some(c => c !== null && c !== ''));
  console.log(`Non-empty rows count: ${nonEmptyRows.length}`);
  
  // Print first 5 non-empty rows
  for (let j = 0; j < Math.min(6, nonEmptyRows.length); j++) {
    const item = nonEmptyRows[j];
    console.log(`Row ${item.i + 1}:`, JSON.stringify(item.r.slice(0, 15)));
  }
}
