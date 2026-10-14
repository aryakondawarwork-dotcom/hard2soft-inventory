import fs from 'fs';
import { SHEET_NAMES, SPREADSHEET_ID, GoogleSheetsService } from '../server/services/googleSheetsService.js';
import { google } from 'googleapis';

const key = JSON.parse(fs.readFileSync('service-account.json', 'utf8'));
const auth = new google.auth.GoogleAuth({ credentials: key, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
const sheets = google.sheets({ version: 'v4', auth });

const ranges = Object.values(SHEET_NAMES).map(name => `'${name}'!A1:Z500`);
const res = await sheets.spreadsheets.values.batchGet({ spreadsheetId: SPREADSHEET_ID, ranges });
const rawSheets = {};
Object.keys(SHEET_NAMES).forEach((key, idx) => {
  const sheetName = SHEET_NAMES[key];
  rawSheets[sheetName] = res.data.valueRanges[idx]?.values || [];
});

const svc = new GoogleSheetsService();
const data = svc.parseRawSheets(rawSheets);
console.log('Purchases parsed:', data.purchases.length);
console.log('Batches parsed:', data.batches.length);
console.log('Sales orders parsed:', data.salesOrders.length);
console.log('Raw materials parsed:', data.rawMaterials.length);

process.exit(0);
