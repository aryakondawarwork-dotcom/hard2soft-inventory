import { GoogleSheetsService, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';
import { DataStore } from '../server/services/dataStore.js';

async function main() {
  const gss = new GoogleSheetsService();
  await gss.initClient();
  const res = await gss.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "'DAILY MANUFACTURING '!D1:X30"
  });
  const rows = res.data.values || [];
  console.log('Row 6 (Headers 1):', JSON.stringify(rows[5]));
  console.log('Row 7 (Headers 2):', JSON.stringify(rows[6]));
  console.log('Last 2 rows:');
  for (let i = Math.max(0, rows.length - 2); i < rows.length; i++) {
    console.log('Row ' + (i + 1) + ':', JSON.stringify(rows[i]));
  }

  console.log('\n--- DATASTORE & FIFO INSPECTION ---');
  const ds = new DataStore();
  await ds.initialize();
  const owner = { id: 'owner', role: 'owner' };
  const rawMaterials = ds.getRawMaterials(owner);
  const pkgBox = rawMaterials.find(m => m.name.toLowerCase().includes('packaging') || m.id === 'RM012' || m.name.toLowerCase().includes('box'));
  console.log('\nPackaging Boxes Material Balance:');
  console.log(JSON.stringify(pkgBox, null, 2));

  console.log('\nAll Raw Materials current stock:');
  rawMaterials.forEach(m => {
    console.log(`${m.id} | ${m.name}: stock = ${m.currentStock} ${m.unit} (initial: ${m.initialStock}, consumed: ${m.totalConsumed})`);
  });
}

main().catch(console.error);
