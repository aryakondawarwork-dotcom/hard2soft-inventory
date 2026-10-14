/**
 * Hard2Soft Inventory & Operations Server
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRouter from './routes/api.js';
import { masterDataStore } from './services/dataStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.originalUrl.startsWith('/api') && req.method !== 'OPTIONS') {
      console.log(`[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Mount API routes
app.use('/api', apiRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    isInitialized: masterDataStore.isInitialized,
    syncStatus: masterDataStore.googleSheetsService.getStatus()
  });
});

// Serve frontend static files
const clientDist = path.resolve(__dirname, '..', 'client', 'dist');
const publicDir = path.resolve(__dirname, '..', 'public');

if (express.static(clientDist)) {
  app.use(express.static(clientDist));
}
app.use(express.static(publicDir));

// Fallback to index.html for SPA client routing
app.use((req, res) => {
  const indexPath = path.join(publicDir, 'index.html');
  res.sendFile(indexPath);
});

// Start Server & Background Polling
async function startServer() {
  try {
    // 1. Initialize master business data store
    await masterDataStore.initialize();

    // 2. Start HTTP server
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n======================================================`);
      console.log(`🚀 HARD2SOFT BUSINESS APPLICATION RUNNING ON PORT ${PORT}`);
      console.log(`🌐 Local URL: http://localhost:${PORT}`);
      console.log(`🔐 Default Owner: owner@hard2soft.com`);
      console.log(`👷 Default Employee: employee@hard2soft.com`);
      console.log(`======================================================\n`);
    });

    process.on('uncaughtException', (err) => {
      console.error('[UNCAUGHT EXCEPTION]', err);
    });
    process.on('unhandledRejection', (reason) => {
      console.error('[UNHANDLED REJECTION]', reason);
    });

    // 3. Background Sync Poller (Every 5 seconds as specified)
    const SYNC_INTERVAL_MS = 5000;
    setInterval(async () => {
      try {
        if (!masterDataStore.googleSheetsService.isSyncing) {
          // Poll for changes
          const status = masterDataStore.googleSheetsService.getStatus();
          if (status.isLiveSyncEnabled) {
            await masterDataStore.syncNow({ id: 'background_poller', role: 'system' });
          }
        }
      } catch (err) {
        // Log quietly so poller doesn't spam console
      }
    }, SYNC_INTERVAL_MS);

    return server;
  } catch (err) {
    console.error('Fatal startup error:', err);
    process.exit(1);
  }
}

// Only auto-start if run directly
if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export { app, startServer };
