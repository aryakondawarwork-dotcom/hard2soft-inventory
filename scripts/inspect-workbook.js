import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';

const filePath = path.resolve('HARD2SOFT_INVENTORY.xlsx');

if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

const workbook = xlsx.readFile(filePath, { cellFormula: true, cellDates: true });
console.log('Sheet Names:', workbook.SheetNames);

const report = {};

for (const sheetName of workbook.SheetNames) {
  const sheet = workbook.Sheets[sheetName];
  const range = xlsx.utils.decode_range(sheet['!ref'] || 'A1:A1');
  
  // Get raw rows
  const rawRows = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: false, dateNF: 'yyyy-mm-dd' });
  const rawRowsWithFormulas = [];
  
  // Also collect cell formulas
  for (let r = 0; r <= Math.min(range.e.r, 25); r++) {
    const rowObj = {};
    for (let c = 0; c <= range.e.c; c++) {
      const cellAddress = xlsx.utils.encode_cell({ r, c });
      const cell = sheet[cellAddress];
      if (cell) {
        rowObj[xlsx.utils.encode_col(c)] = {
          v: cell.v,
          w: cell.w,
          t: cell.t,
          f: cell.f || null
        };
      }
    }
    if (Object.keys(rowObj).length > 0) {
      rawRowsWithFormulas.push({ row: r + 1, cells: rowObj });
    }
  }

  report[sheetName] = {
    range: sheet['!ref'],
    totalRows: rawRows.length,
    headerCandidates: rawRows.slice(0, 5),
    firstRows: rawRows.slice(0, 15),
    sampleWithFormulas: rawRowsWithFormulas.slice(0, 10)
  };
}

fs.writeFileSync('scripts/sheet_analysis.json', JSON.stringify(report, null, 2));
console.log('Successfully wrote analysis to scripts/sheet_analysis.json');
