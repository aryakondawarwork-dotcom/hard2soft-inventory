import xlsx from 'xlsx';

const wb = xlsx.readFile('HARD2SOFT_INVENTORY.xlsx', { cellFormulas: true });
const rm = wb.Sheets['RAW MATERIAL '];

console.log('=== RAW MATERIAL FORMULAS OR VALUES ===');
for (const cell in rm) {
  if (cell.startsWith('!')) continue;
  const c = rm[cell];
  if (c.f || (c.v !== undefined && c.v !== '')) {
    console.log(`${cell}: val="${c.w || c.v}", formula="${c.f || ''}"`);
  }
}
