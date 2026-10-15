import { GoogleSheetsService, SHEET_NAMES, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();
  const resSales = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'SALES AND DISPATCH '!A1:Z7`
  });
  console.log('--- SALES AND DISPATCH HEADERS ---');
  resSales.data.values.forEach((row, i) => {
    console.log(`Row ${i + 1}:`, JSON.stringify(row));
  });

  const resPo = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'PURCHASES'!A1:Z7`
  });
  console.log('--- PURCHASES HEADERS ---');
  resPo.data.values.forEach((row, i) => {
    console.log(`Row ${i + 1}:`, JSON.stringify(row));
  });
}

main().catch(console.error);
