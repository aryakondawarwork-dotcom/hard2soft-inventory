import { GoogleSheetsService, SHEET_NAMES, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();
  
  for (const [key, sName] of Object.entries(SHEET_NAMES)) {
    const res = await svc.sheetsClient.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `'${sName}'!A1:Z300`
    });
    const rows = res.data.values || [];
    rows.forEach((r, idx) => {
      const str = JSON.stringify(r || []).toUpperCase();
      if (str.includes('TANMAY') || str.includes('HOTI')) {
        console.log(`Live Sheet "${sName}", Row ${idx + 1}:`, JSON.stringify(r));
      }
    });
  }
}

main().catch(console.error);
