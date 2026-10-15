import { GoogleSheetsService, SHEET_NAMES, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function test() {
  const svc = new GoogleSheetsService();
  await svc.initClient();

  const idColLetter = 'E';
  const existingDataRes = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!${idColLetter}1:${idColLetter}500`
  });
  const idValues = existingDataRes.data.values || [];
  console.log('Total ID rows found in col E:', idValues.length);
  idValues.forEach((row, i) => {
    if (row && row[0]) console.log(`Row ${i + 1}: ${row[0]}`);
  });
}

test().catch(console.error);
