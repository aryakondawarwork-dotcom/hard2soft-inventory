# Secure Google Sheets Integration Setup Guide

Hard2Soft is built with a secure architecture that never exposes credentials in the frontend and never requires making your private spreadsheet public.

Currently, the application runs against your **100% verified live spreadsheet snapshot** (`HARD2SOFT_INVENTORY.xlsx`). When you are ready to enable direct live read/write sync to your Google Drive workbook, follow either Option A (Recommended) or Option B below.

---

## Option A: Google Cloud Service Account (Recommended)

This connects your backend directly to the Google Sheets v4 API.

### Step 1: Create a Service Account in Google Cloud Console
1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one (e.g. `Hard2Soft-Operations`).
3. In the sidebar, go to **APIs & Services > Library**.
4. Search for **Google Sheets API** and click **Enable**.
5. Go to **APIs & Services > Credentials**.
6. Click **Create Credentials > Service Account**:
   - Service account name: `hard2soft-inventory-sync`
   - Role: Not required (or `Editor`)
   - Click **Done**.

### Step 2: Generate a JSON Key
1. Click on your newly created service account email (e.g. `hard2soft-inventory-sync@...iam.gserviceaccount.com`).
2. Go to the **Keys** tab.
3. Click **Add Key > Create new key > JSON**.
4. A JSON file will download to your computer.

### Step 3: Add the Key to Your Application
1. Rename or move the downloaded JSON file to your application folder as `service-account.json`.
2. Open your `.env` file in `d:\BABLI\.env` and set:
   ```env
   GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./service-account.json
   ```

### Step 4: Share Your Google Sheet with the Service Account
1. Open your Google Sheet in your browser:
   `https://docs.google.com/spreadsheets/d/1odFVMNJ1C6JDqHdfAguTPpx_HZL3WAMuC_CAkW7NaTA/edit`
2. Click the green **Share** button in the top right.
3. Paste your service account email (e.g. `hard2soft-inventory-sync@...iam.gserviceaccount.com`).
4. Set permission to **Editor**.
5. Uncheck "Notify people" and click **Share**.

### Step 5: Restart the Server
Restart your application:
```powershell
npm start
```
The application will detect the key, log `[GoogleSheetsService] Initialized Google Sheets API with keyFile`, and display a green `GOOGLE_API` badge in the UI!

---

## Option B: Google Apps Script Webhook (Alternative)

If you prefer not to create a Google Cloud project, you can deploy a lightweight Google Apps Script Web App attached directly to your sheet.

### Step 1: Open Apps Script
1. In your Google Sheet, click **Extensions > Apps Script**.
2. Replace any sample code with the webhook script located in `scripts/google-apps-script-webhook.js`.
3. Click **Deploy > New deployment**.
4. Select type **Web app**:
   - Description: `Hard2Soft Sync Webhook`
   - Execute as: **Me**
   - Who has access: **Anyone** (protected by your private bearer secret token).
5. Click **Deploy** and copy the **Web App URL**.

### Step 2: Configure in Application
Add the URL to your `.env` file:
```env
GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/your-deployment-id/exec
GOOGLE_SYNC_SECRET=your_custom_secret_key
```

Restart the application. The system will sync via the authenticated Apps Script webhook!
