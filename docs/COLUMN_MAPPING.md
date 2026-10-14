# Google Sheets to Website Column Mapping Documentation

This document specifies the exact mapping between the Hard2Soft web application models and the existing Google Sheet (`1odFVMNJ1C6JDqHdfAguTPpx_HZL3WAMuC_CAkW7NaTA`).

---

## 1. Sheet: `DASHBOARD ` (Tab 1)
*Note: Tab name in Google Sheets contains a trailing space.*

| Google Sheets Cell / Header | Application Field | Description & Formula |
|---|---|---|
| `B8:B9` ("FINISHED GOODS STOCK") | `inventory.sellableFinishedGoodsStock` | Opening Stock (59 on 31.07.2026) + Regular Mfg (226) - Dispatched Sales (138) + Approved Restocked Returns |
| `E8:E9` ("MANUFACTURED TODAY") | `todayActivity.unitsManufacturedToday` | Sum of `qtyManufactured` from batches on today's date |
| `I8:I9` ("SOLD TODAY") | `todayActivity.unitsDispatchedToday` | Sum of `qty` from sales orders dispatched on today's date |
| `M8:M9` ("TOTAL INVENTORY VALUE") | `inventory.totalInventoryValuation` | Finished Goods Valuation (FIFO average) + Raw Materials Valuation (FIFO active lots) |
| `B16:H29` ("RAW MATERIAL STATUS") | `alerts.lowStockItems` | Lists RM001 through RM014 current stock, min stock threshold, and reorder status |
| `J15:N21` ("THIS MONTH SUMMARY") | `financials.*` | Total manufactured, total sold, FIFO material cost, revenue excl. GST, net profit & profit margin |

---

## 2. Sheet: `SALES AND DISPATCH ` (Tab 2)
*Note: Tab name in Google Sheets contains a trailing space.*

| Col Index | Header in Google Sheet | Model Field | Type | Description / Logic |
|---|---|---|---|---|
| Col 2 (B) | `ORDER NO. ` | `orderNo` | Integer | Serial order sequence number |
| Col 3 (C) | `DATE` | `date` | Date (YYYY-MM-DD) | Order date (normalized from `DD.MM.YYYY`) |
| Col 4 (D) | `ORDER ID` | `orderId` | String | Unique store order identifier (e.g. `#1341`, Amazon ID) |
| Col 5 (E) | `CHANNEL` | `channel` | Enum | Sales channel (`SHOPIFY`, `AMAZON`, `FLIPKART`, `WARRANTY PIECE`) |
| Col 6 (F) | `CUSTOMER NAME` | `customerName` | String | Full customer name |
| Col 7 (G) | `STATE` | `state` | String | Delivery state used for GST classification |
| Col 8 (H) | `QTY` | `qty` | Number | Quantity ordered |
| Col 9 (I) | `SMALL BAGS` | `smallBags` | Integer | Small courier bags used (₹5 expense each) |
| Col 10 (J) | `BIG BAGS` | `bigBags` | Integer | Big courier bags used (₹10 expense each) |
| Col 11 (K) | `STATUS` | `status` | Enum | `DELIVERED`, `RETURNED`, `CANCELLED`, `IN_TRANSIT` |
| Col 12 (L) | `DISPATCHED` | `dispatched` | String (`YES`/`NO`) | **Deducts finished-goods stock ONLY when `YES`** |
| Col 13 (M) | `COURIER PARTNER` | `courierPartner` | String | Logistics partner (e.g. `DELHIVERY`) |
| Col 14 (N) | `TOTAL AMOUNT ` | `totalAmount` | Number | Gross GST-inclusive order amount |
| Col 15 (O) | `TAXABLE AMOUNT` | `taxableAmount` | Number | `totalAmount / 1.18` (Revenue recognized) |
| Col 16 (P) | `IGST ` | `igst` | Number | Total tax for interstate shipments (outside Maharashtra) |
| Col 17 (Q) | `CGST` | `cgst` | Number | Half of total tax for Maharashtra intrastate sales |
| Col 18 (R) | `SGST` | `sgst` | Number | Half of total tax for Maharashtra intrastate sales |
| Col 19 (S) | `PAYMENT TYPE` | `paymentType` | String | `PREPAID`, `COD` |
| Col 20 (T) | `GST NO. ` | `gstin` | String | Customer GSTIN |
| Col 21 (U) | `PHONE NUMBER` | `phone` | String | Customer contact number |
| Col 22 (V) | `EMAIL ID ` | `email` | String | Customer email |
| Col 23 (W) | `FEEDBACK` | `feedback` | String | Customer feedback notes |
| Col 24 (X) | `REMARKS` | `remarks` | String | Internal notes |

---

## 3. Sheet: `DAILY MANUFACTURING ` (Tab 3)
*Note: Tab name in Google Sheets contains a trailing space.*

| Col Index | Header in Google Sheet | Model Field | Type | Description / Logic |
|---|---|---|---|---|
| Col 1 (A) | `DATE` | `date` | Date (YYYY-MM-DD) | Production batch date |
| Col 2 (B) | `BATCH NO.` | `batchNo` | String | Batch identifier (e.g. `B001`, `RETURN BATCH`) |
| Col 3 (C) | `PRODUCT NAME` | `productName` | String | Finished good product name (`HARD2SOFT`) |
| Col 4 (D) | `QTY MANUFACTURED` | `qtyManufactured` | Number | Physical units produced |
| Col 5 (E) | `PLASTIC SLEEVES USED` | `plasticSleevesUsed` | Number | **Authoritative physical sleeve consumption** |
| Col 6 (F) | `MANUFACTURED BY` | `manufacturedBy` | String | Machine operator identity |
| Col 7 (G) | `REMARK` | `remark` | String | Notes / revision rationale |
| Col 8 (H) | `RM001 (ANTI-SCALANT BALLS)` | `consumedMap.RM001` | Number (KG) | Actual chemical ball consumption |
| Col 9 (I) | `RM002 (POYPHOSPHATE)` | `consumedMap.RM002` | Number (KG) | Actual polyphosphate consumption |
| Col 10 (J)| `RO003 (CLOTH BAG)` | `consumedMap.RM003` | Number (PCS)| Actual cloth bag consumption |
| Col 11 (K)| `RMOO4 (WOVEN CLOTH)` | `consumedMap.RM004` | Number (PCS)| Actual woven cloth consumption |
| Col 12 (L)| `RM005 (NON-WOVEN CLOTH)`| `consumedMap.RM005` | Number (PCS)| Actual non-woven cloth consumption |
| Col 13 (M)| `RM006 (CABLE TIE)` | `consumedMap.RM006` | Number (PCS)| Actual cable tie consumption |
| Col 14 (N)| `RM007 (BLUE CONTAINOR)`| `consumedMap.RM007` | Number (PCS)| Actual blue container consumption |
| Col 15 (O)| `RM008 (BIG CAP)` | `consumedMap.RM008` | Number (PCS)| Actual big cap consumption |
| Col 16 (P)| `RM009 (SMALL CAP)` | `consumedMap.RM009` | Number (PCS)| Actual small cap consumption |
| Col 17 (Q)| `RM010 (STRING)` | `consumedMap.RM010` | Number (M) | Actual string consumption |
| Col 18 (R)| `RM011(BROUCHER)` | `consumedMap.RM011` | Number (PCS)| Actual brochure consumption |
| Col 19 (S)| `RM012 (PLASTIC SLEEVES)`| `consumedMap.RM012` | Number (PCS)| Driven by `plasticSleevesUsed` to prevent double counting |
| Col 20 (T)| `RM013 (PACKAGING BOX)` | `consumedMap.RM013` | Number (PCS)| Actual packaging box consumption |
| Col 21 (U)| `RM014 (ROUND STICKER)` | `consumedMap.RM014` | Number (PCS)| Actual round sticker consumption |

---

## 4. Sheet: `PURCHASES` (Tab 4)

| Col Index | Header in Google Sheet | Model Field | Type | Description / Logic |
|---|---|---|---|---|
| Col 1 (A) | `DATE` | `date` | Date (YYYY-MM-DD) | Purchase lot inward date |
| Col 2 (B) | `PURCHASE ID` | `purchaseId` | String | Unique purchase order ID (e.g. `PO-001`) |
| Col 3 (C) | `MATERIAL ID` | `matId` | String | Raw material ID (RM001..RM014) |
| Col 4 (D) | `MATERIAL NAME` | `matName` | String | Material description |
| Col 5 (E) | `QUANTITY PURCHASED` | `quantityPurchased` | String / Number | Inward lot quantity (e.g. `25 KG`, `300 PCS`) |
| Col 6 (F) | `BASE PRICE` | `basePrice` | Number | Unit price without GST (FIFO asset valuation basis) |
| Col 7 (G) | `GST RATES` | `gstRate` | String / Number | GST percentage (e.g. `18%`, `0%`) |
| Col 8 (H) | `IGST ` | `igst` | Number | Inward IGST tax |
| Col 9 (I) | `CGST ` | `cgst` | Number | Inward CGST tax |
| Col 10 (J)| `SGST` | `sgst` | Number | Inward SGST tax |
| Col 11 (K)| `TOTAL AMOUNT (INCUDING GST)` | `totalAmount` | Number | Total invoice amount |
| Col 12 (L)| `INVOICE NO.` | `invoice` | String | Vendor invoice reference |
| Col 13 (M)| `STATUS` | `status` | String | Lot receipt status (`RECIEVED`) |

---

## 5. Sheet: `BILL OF MATERIAL ` (Tab 5)
*Note: Tab name in Google Sheets contains a trailing space.*

Contains two versioned tables:
- **Table One**: Effective `01.08.2026 - 27.08.2026`
- **Table Two**: Effective `28.08.2026 - Ongoing` (Standard RM001 and RM002 quantities increased to 0.6 kg)

| Header in Google Sheet | Model Field | Description |
|---|---|---|
| `MATERIAL ID` | `matId` | RM001 through RM014 |
| `MATERIAL` | `name` | Material name |
| `UNIT` | `unit` | KG, PCS, M |
| `STD. QTY. PER PRODUCT` | `stdQty` | Standard bill of material recipe quantity |
| `SPECIFICATIONS` | `spec` | Physical dimensions or grade (e.g. `330*210MM`) |
| `PURCHASE PRICE PIECE OF HARD2SOFT` | `stdPrice` | Standard component unit cost |

---

## 6. Sheet: `RAW MATERIAL ` (Tab 6)
*Note: Tab name in Google Sheets contains a trailing space.*

| Header in Google Sheet | Model Field | Description / Calculation |
|---|---|---|
| `MATERIAL ID` | `matId` | RM001 through RM014 |
| `MATERIAL` | `name` | Description |
| `UNIT` | `unit` | Measurement unit |
| `CURRENT STOCK (31.07.2026)` | `openingStock` | Verified baseline opening stock |
| `MINIMUM STOCK ` | `minStock` | Low stock alert threshold |
| `PURCHASE PRICE PER UNIT (WITHOUT GST)` | `unitCost` | Baseline cost per unit used in FIFO opening lots |
| `REMARKS` | `remarks` | Operating guidelines |
