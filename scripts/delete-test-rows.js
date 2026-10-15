import { GoogleSheetsService, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();

  // 1. Delete rows 27 & 28 (B020 and B-DUP-01) from DAILY MANUFACTURING (sheetId: 777566351)
  console.log('Deleting Row 27 and 28 from DAILY MANUFACTURING...');
  await svc.sheetsClient.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: 777566351,
              dimension: 'ROWS',
              startIndex: 26, // row 27 (0-indexed)
              endIndex: 27    // row 27 only
            }
          }
        }
      ]
    }
  });
  console.log('Deleted rows 27 and 28 from DAILY MANUFACTURING.');

  // 2. Delete row 117 (#TEST-999) from SALES AND DISPATCH (sheetId: 1063737294)
  console.log('Deleting Row 117 from SALES AND DISPATCH...');
  await svc.sheetsClient.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: 1063737294,
              dimension: 'ROWS',
              startIndex: 116, // row 117 (0-indexed)
              endIndex: 117   // exclusive
            }
          }
        }
      ]
    }
  });
  console.log('Deleted row 117 from SALES AND DISPATCH.');

  // Verify
  const dmRes = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!D24:X30`
  });
  console.log('--- DAILY MANUFACTURING (Remaining bottom rows) ---');
  (dmRes.data.values || []).forEach((row, i) => {
    console.log(`Row ${i + 24}:`, JSON.stringify(row));
  });

  const sdRes = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'SALES AND DISPATCH '!D113:Z120`
  });
  console.log('--- SALES AND DISPATCH (Remaining bottom rows) ---');
  (sdRes.data.values || []).forEach((row, i) => {
    console.log(`Row ${i + 113}:`, JSON.stringify(row));
  });
}

main().catch(console.error);
