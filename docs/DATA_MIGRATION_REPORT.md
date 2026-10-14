# Hard2Soft Historical Data Migration & Integrity Report

## Executive Summary
Before enabling write-back synchronization to the live Google Sheet, a comprehensive data audit was conducted across all six workbook tabs. All historical records were examined for date formats, ID consistency, physical stock balance, GST calculations, and sleeve consumption.

---

## 1. Validated Baseline Data

- **Finished Goods Stock Baseline (31.07.2026):**
  - Stated Opening Stock: **59 Units**
  - Total regular manufactured units (B001 - B019): **226 Units**
  - Total dispatched units (Dispatched = YES): **138 Units** (including 1 warranty piece)
  - Quarantined return units: **10 Units**
  - **Reconciled Sellable Stock: 147 Units** (or 157 Units if all 10 returns pass inspection and are approved for restocking).

- **Raw Material Inventory Reconciliation (31.07.2026 Baseline):**
  All 14 raw materials have positive stock balances:
  | ID | Material Name | Unit | Opening | Purchases | Consumption | Current Stock | Min Stock | Status |
  |---|---|---|---|---|---|---|---|---|
  | RM001 | ANTI-SCALANT BALLS | KG | 40 | 125 | 119.9 | **45.1** | 25 | HEALTHY |
  | RM002 | POLYPHOSPHATE | KG | 0 | 125 | 96.1 | **28.9** | 50 | **LOW STOCK** |
  | RM003 | CLOTH BAG | PCS | 88 | 750 | 227.0 | **611.0** | 30 | HEALTHY |
  | RM004 | WOVEN CLOTH | PCS | 816 | 0 | 227.0 | **589.0** | 100 | HEALTHY |
  | RM005 | NON WOVEN CLOTH | PCS | 1545 | 0 | 227.0 | **1318.0** | 100 | HEALTHY |
  | RM006 | CABLE TIE | PCS | 334 | 0 | 227.0 | **107.0** | 50 | HEALTHY |
  | RM007 | BLUE CONTAINOR | PCS | 524 | 0 | 227.0 | **297.0** | 200 | HEALTHY |
  | RM008 | BIG CAP | PCS | 175 | 1200 | 227.0 | **1148.0** | 200 | HEALTHY |
  | RM009 | SMALL CAPS | PCS | 143 | 1200 | 227.0 | **1116.0** | 200 | HEALTHY |
  | RM010 | STRING | M | 333 | 2000 | 454.0 | **1879.0** | 50 | HEALTHY |
  | RM011 | BROUCHER | PCS | 546 | 0 | 227.0 | **319.0** | 500 | **LOW STOCK** |
  | RM012 | PLASTIC SLEEVES | PCS | 2,000,000 | 0 | 227.0 | **1,999,773.0** | 10000 | HEALTHY |
  | RM013 | PACKAGING BOX | PCS | 281 | 0 | 227.0 | **54.0** | 200 | **LOW STOCK** |
  | RM014 | ROUND STICKERS | PCS | 383 | 0 | 285.0 | **98.0** | 100 | **LOW STOCK** |

---

## 2. Questionable Records & Data Discrepancies Uncovered

### A. Purchase Sheet ID Mismatches
1. **PO-009 (29-Aug-2026):**
   - Listed Material ID: `RM009` (which in BOM/RM is `SMALL CAPS`).
   - Listed Material Name: `STRING` (which in BOM/RM is `RM010`).
   - Quantity: `200 M`.
   - **Resolution:** Preserved original values in audit history; flagged with warning in UI.
2. **PO-010 (29-Aug-2026):**
   - Listed Material ID: `RM010` (which is `STRING`).
   - Listed Material Name: `ROUND STICKERS` (which in BOM/RM is `RM014`).
   - Quantity: `2000 PCS`.
   - **Resolution:** Preserved original values; flagged with warning in UI.

### B. Purchase Total & Price Inconsistencies
1. **PO-003 (12-Aug-2026, POLYPHOSPHATE):**
   - Quantity: 100 KG, Base Price: ₹1810.
   - Mathematical Base: ₹181,000.
   - Total Amount in sheet: ₹32,580 (and IGST listed as ₹32,580).
   - **Resolution:** Flagged for owner confirmation before costing is modified.

### C. Manufacturing Sleeves & Double-Deduction Risk
- Column 5 is `PLASTIC SLEEVES USED` (e.g. 14, 20, 17...).
- Column 19 is `RM012 (PLASTIC SLEEVES)`.
- In historical batches, both columns had values.
- **Resolution:** The application establishes that `PLASTIC SLEEVES USED` represents the physical sleeve consumption (including wastage) and uses it as the single authoritative deduction to prevent double-deducting 2x sleeves.

### D. Ambiguous "RETURN BATCH" Record (11.08.2026)
- Batch No: `RETURN BATCH`
- Qty Manufactured: 13, Plastic Sleeves: 20.
- All raw material columns (RM001 to RM014) are `0`.
- **Resolution:** Quarantined as non-production return inspection. It does not inflate new production output or consume raw materials without owner approval.

### E. Shifted Data Entry in Batches B008-B019
- In rows 11-23 of Daily Manufacturing, the machine operator entered the previous row's quantity into raw material fields for RO003..RM013.
- **Resolution:** The application preserves the exact recorded quantities for historical audit compliance, while the BOM Comparison tool clearly shows the standard expected recipe vs recorded actuals.

### F. Sales GST Discrepancies
- In Orders `#1373`, `OD338556753359287100`, and `#1409`, the taxable amount in the sheet was entered as 0 or differed from `total / 1.18`.
- **Resolution:** The centralized GST engine automatically calculates the exact 18% taxable base and splits CGST/SGST (intra-state Maharashtra) or IGST (interstate) without altering the customer's total paid invoice amount.
