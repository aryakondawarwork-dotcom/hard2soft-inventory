import { GoogleSheetsService, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();

  const dmRes = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!D20:X35`
  });
  console.log('--- DAILY MANUFACTURING (Rows 20+) ---');
  (dmRes.data.values || []).forEach((row, i) => {
    console.log(`Row ${i + 20}:`, JSON.stringify(row));
  });

  const sdRes = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'SALES AND DISPATCH '!D110:Z125`
  });
  console.log('--- SALES AND DISPATCH (Rows 110+) ---');
  (sdRes.data.values || []).forEach((row, i) => {
    console.log(`Row ${i + 110}:`, JSON.stringify(row));
  });
}

main().catch(console.error);
