import { GoogleSheetsService } from '../server/services/googleSheetsService.js';
import { masterDataStore } from '../server/services/dataStore.js';

async function main() {
  await masterDataStore.initialize();
  const fg = masterDataStore.analyticsEngine.getFinishedGoodsStock();
  console.log('--- FINISHED GOODS STOCK BREAKDOWN ---');
  console.log(JSON.stringify(fg, null, 2));

  const movements = masterDataStore.salesEngine.getFinishedGoodsMovements();
  console.log('\n--- SALES MOVEMENTS ---');
  console.log(JSON.stringify(movements, null, 2));

  console.log('\n--- RESTOCKED ORDERS LIST ---');
  masterDataStore.salesEngine.orders
    .filter(o => o.status === 'RETURNED')
    .forEach(o => {
      console.log(`Order ${o.orderNo} (${o.orderId}): Customer: "${o.customerName}", returnApproved: ${o.returnApproved}, qty: ${o.qty}`);
    });
}

main().catch(console.error);
