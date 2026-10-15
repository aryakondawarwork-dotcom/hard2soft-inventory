import { GoogleSheetsService, SHEET_NAMES, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();

  // 1. Read Row 27
  const res = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!A27:Z27`
  });
  const row27 = res.data.values ? res.data.values[0] : [];
  console.log('Current Row 27:', JSON.stringify(row27));

  // The actual values entered:
  // Date: 15.10.2026, Batch: B020, Product: HARD2SOFT, Qty: 10, Sleeves: 12, By: MAYURI, Remark: "", RM001: 6, RM002: 4, RM003: 10, RM004: 10, RM005: 10, RM006: 10, RM007: 10, RM008: 10, RM009: 10, RM010: 20, RM011: 10, RM012: 12, RM013: 10, RM014: 0
  
  // Find non-empty values
  const nonEmpties = row27.filter(v => v !== '');
  console.log('Non-empty values:', JSON.stringify(nonEmpties));

  // The correct table row from D27 to X27 (21 columns: Date, Batch, Product, Qty, Sleeves, By, Remark, RM001..RM014)
  const correctedRow = [
    "15.10.2026",
    "B020",
    "HARD2SOFT",
    "10",
    "12",
    "MAYURI",
    "",
    "6",
    "4",
    "10",
    "10",
    "10",
    "10",
    "10",
    "10",
    "10",
    "20",
    "10",
    "12",
    "10",
    "10" // RM014 or nonEmpties[nonEmpties.length - 1]
  ];

  // First clear the whole row 27 A27:Z27
  await svc.sheetsClient.spreadsheets.values.clear({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!A27:Z27`
  });

  // Then write into D27:X27
  await svc.sheetsClient.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!D27`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [correctedRow]
    }
  });

  console.log('Row 27 aligned successfully starting at Column D!');

  // Read back to verify
  const verify = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'DAILY MANUFACTURING '!A27:Z27`
  });
  console.log('Verified Row 27:', JSON.stringify(verify.data.values[0]));
}

main().catch(console.error);
