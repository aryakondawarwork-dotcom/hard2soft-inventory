import { GoogleSheetsService, SHEET_NAMES, SPREADSHEET_ID } from '../server/services/googleSheetsService.js';

async function main() {
  const svc = new GoogleSheetsService();
  await svc.initClient();
  const res = await svc.sheetsClient.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `'SALES AND DISPATCH '!D6:Z130`
  });
  const rows = res.data.values || [];
  const headers = rows[0] || [];
  console.log('--- RETURNED ORDERS ---');
  rows.slice(1).forEach((r, idx) => {
    // Column status is index 9 (Column M)
    const orderNo = r[0];
    const date = r[1];
    const orderId = r[2];
    const channel = r[3];
    const customer = r[4];
    const status = r[9];
    if (String(status).toUpperCase().includes('RETURN')) {
      console.log(`Order ${orderNo} (${orderId}), Date: ${date}, Customer: "${customer}", Status: ${status}`);
    }
  });
}

main().catch(console.error);
