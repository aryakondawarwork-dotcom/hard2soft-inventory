import { GoogleSheetsService, SPREADSHEET_ID, SHEET_NAMES } from '../server/services/googleSheetsService.js';

async function main() {
  const gss = new GoogleSheetsService();
  await gss.initClient();
  const res = await gss.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "'RAW MATERIAL '!A1:O25"
  });
  console.log('RAW MATERIAL Sheet rows:');
  (res.data.values || []).forEach((row, i) => console.log('Row ' + (i + 1) + ':', JSON.stringify(row)));
}

main().catch(console.error);
