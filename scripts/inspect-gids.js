import { GoogleSheetsService, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();
  const meta = await svc.sheetsClient.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID
  });
  console.log('--- SHEET TABS & GIDS ---');
  meta.data.sheets.forEach(s => {
    console.log(`Title: "${s.properties.title}", sheetId: ${s.properties.sheetId}`);
  });
}

main().catch(console.error);
