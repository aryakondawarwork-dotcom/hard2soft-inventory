import { GoogleSheetsService, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';
import { DataStore } from '../server/services/dataStore.js';

async function main() {
  const ds = new DataStore();
  await ds.initialize();
  const balances = ds.fifoEngine.getMaterialBalances();

  const gss = new GoogleSheetsService();
  await gss.initClient();

  // Read current rows 9 to 22 in RAW MATERIAL sheet
  const res = await gss.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "'RAW MATERIAL '!B9:H22"
  });

  const rows = res.data.values || [];
  console.log('Current rows count:', rows.length);

  // Prepare updated column E (index 3 in B..H, which is Column E in sheet)
  const updatedColE = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const matId = String(row[0]).trim(); // e.g. RM001, RM013
    const bal = balances[matId];
    if (bal) {
      console.log(`Updating ${matId} (${bal.name}): was ${row[3]}, now ${bal.currentStock}`);
      updatedColE.push([bal.currentStock]);
    } else {
      updatedColE.push([row[3]]);
    }
  }

  // Write updated current stock to 'RAW MATERIAL '!E9:E22
  console.log('\nWriting live current stock to Google Sheets RAW MATERIAL tab (E9:E22)...');
  await gss.sheetsClient.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: "'RAW MATERIAL '!E9:E22",
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: updatedColE }
  });
  console.log('Successfully updated RAW MATERIAL Column E in Google Sheets!');

  // Verify read-back
  const verifyRes = await gss.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "'RAW MATERIAL '!B9:E22"
  });
  console.log('\n--- VERIFIED GOOGLE SHEET RAW MATERIAL CURRENT STOCK ---');
  (verifyRes.data.values || []).forEach(r => {
    console.log(`${r[0]} | ${r[1]}: Current Stock in Sheet = ${r[3]}`);
  });
}

main().catch(console.error);
