import { GoogleSheetsService, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const gss = new GoogleSheetsService();
  await gss.initClient();
  const originalValues = [
    ['40'],
    ['0'],
    ['88'],
    ['816'],
    ['1545'],
    ['334'],
    ['524'],
    ['175'],
    ['143'],
    ['333'],
    ['546'],
    ['2000000'],
    ['279'],
    ['383']
  ];
  await gss.sheetsClient.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: "'RAW MATERIAL '!E9:E22",
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: originalValues }
  });
  console.log('Restored RAW MATERIAL sheet with PACKAGING BOX set to 279 and others restored to original values!');

  // Verify
  const verifyRes = await gss.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "'RAW MATERIAL '!B9:E22"
  });
  console.log('\n--- VERIFIED SHEET RAW MATERIAL COLUMN E ---');
  (verifyRes.data.values || []).forEach(r => {
    console.log(`${r[0]} | ${r[1]}: ${r[3]}`);
  });
}

main().catch(console.error);
