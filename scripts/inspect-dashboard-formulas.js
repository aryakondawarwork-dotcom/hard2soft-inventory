import xlsx from 'xlsx';

const wb = xlsx.readFile('HARD2SOFT_INVENTORY.xlsx', { cellFormulas: true });
const dash = wb.Sheets['DASHBOARD '];

console.log('=== DASHBOARD CELLS WITH FORMULAS OR VALUES ===');
for (const cell in dash) {
  if (cell.startsWith('!')) continue;
  const c = dash[cell];
  if (c.f || (c.v !== undefined && c.v !== '')) {
    console.log(`${cell}: val="${c.w || c.v}", formula="${c.f || ''}"`);
  }
}
