# AGUATECH FLOWERP — MASTER DATA & CUT-OVER ERP MIGRATION BLUEPRINT
**Target Enterprise**: Aguatech Material Handling & Industrial Automation  
**Document Code**: AG-SOP-MIG-2026-V1  
**Status**: Ready for Execution | Cut-Over Transition Standard Operating Procedure  
**Applies To**: Tally / Udyog ERP / Busy / Excel to FlowERP Inbuilt Cloud Architecture  

---

## 1. Executive Migration Framework & Cut-Over Strategy

Switching from your legacy ERP / spreadsheets to **Aguatech FlowERP** requires an orderly 3-stage migration pipeline. This guarantees zero business disruption, accurate accounting trial balances, reliable physical stock reconciliation, and uninterrupted customer order fulfillment.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        STAGE 1: MASTER DATA IMPORT                     │
│  • Customer & Vendor Masters (with GSTIN, PAN, MSME 45-day flags)      │
│  • Material & Machine Masters (Raw Steel, Hydraulics, Electrical, OEM) │
│  • Bill of Materials (BOM) & Chart of Accounts (COA)                   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   STAGE 2: CUT-OVER OPENING BALANCES                   │
│  • General Ledger Trial Balance Openings (as of Cut-Over Date)         │
│  • Physical Stock / Inventory Count (Warehouse & Shop Floor)           │
│  • Open Customer Invoices (Sundry Debtors Aging Ledger)                │
│  • Open Vendor Bills (Sundry Creditors Aging Ledger)                   │
│  • Fixed Assets Block with dual-book depreciation schedules            │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   STAGE 3: LIVE OPERATIONAL HANDOVER                   │
│  • Ingest live Indiamart / TradeIndia / Gmail / WhatsApp leads         │
│  • Issue FlowERP CPQ Quotations, Sales Orders & Form GST INV-1         │
│  • Release Shop Floor Work Orders & PDI 125% Load Certificates         │
│  • Track Active AMC Contracts, Preventive Visits & Warranty SLA        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Master Data Templates (Field-by-Field Reference & CSV Schemas)

Prepare your legacy data in standard CSV or Excel files following the exact field definitions below.

---

### Master 1: Customer Master (Sundry Debtors)
*All key accounts, corporate clients, dealers, and direct institutional buyers.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `company_name` | Text | **Yes** | Emerson Process Management / Asian Paints Ltd / Nelson Global |
| `contact_person` | Text | **Yes** | Mr. Rajesh Nalawade |
| `phone_mobile` | Text | **Yes** | `+91-9822000000` (10 digits with country code) |
| `email` | Email | **Yes** | `purchase.pune@emerson.com` |
| `gstin` | Text (15 chars) | **Yes** | `27AAACE1234F1Z5` (State code + PAN + entity + check) |
| `pan` | Text (10 chars) | **Yes** | `AAACE1234F` |
| `billing_address` | Text | **Yes** | Plot 42, MIDC Phase II, Chakan, Pune |
| `shipping_address`| Text | **Yes** | Plant 3 Stores, Gate No. 2, MIDC Chakan, Pune |
| `state` | Text | **Yes** | Maharashtra (Determines CGST+SGST vs IGST) |
| `state_code` | Number | **Yes** | `27` (e.g. 27 for MH, 24 for GJ, 29 for KA) |
| `credit_terms_days`| Number | **Yes** | `30` (or 0 for 100% advance against PI) |
| `credit_limit_inr` | Number | No | `1500000` (Credit ceiling alert in Sales Orders) |
| `assigned_sales_rep`| Email/Name | **Yes** | `yogiraj@aguatech.in` / `pratiksha@aguatech.in` |

**Sample CSV Preview:**
```csv
company_name,contact_person,phone_mobile,email,gstin,pan,billing_address,shipping_address,state,state_code,credit_terms_days,credit_limit_inr,assigned_sales_rep
"Emerson Process Management","Mr. Rajesh Nalawade","+91-9822000000","purchase@emerson.com","27AAACE1234F1Z5","AAACE1234F","Plot 42 MIDC Phase II Chakan Pune","Plot 42 MIDC Phase II Chakan Pune","Maharashtra",27,30,2500000,"yogiraj@aguatech.in"
"Asian Paints Ltd","Mr. K. R. Sharma","+91-9822111111","procurement@asianpaints.com","27AAACA5678G1Z2","AAACA5678G","G-12 MIDC Chakan Industrial Area Pune","G-12 MIDC Chakan Pune","Maharashtra",27,45,5000000,"pratiksha@aguatech.in"
```

---

### Master 2: Vendor / Supplier Master (Sundry Creditors)
*Suppliers of steel, hydraulic cylinders, power packs, electrical controllers, paint, fasteners, and job-work machine shops.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `vendor_name` | Text | **Yes** | Jindal Steel & Power Ltd / Yuken India Ltd / Curtis Instruments |
| `category` | Enum | **Yes** | `RAW_STEEL` \| `HYDRAULICS` \| `ELECTRICAL` \| `OEM_MACHINES` \| `JOB_WORK` \| `HARDWARE` |
| `contact_person` | Text | **Yes** | Sales Manager / Accounts Rep |
| `phone_mobile` | Text | **Yes** | `+91-9823000000` |
| `email` | Email | **Yes** | `sales@jindalsteel.com` |
| `gstin` | Text (15 chars) | **Yes** | `27AAACJ8901L1Z8` |
| `pan` | Text (10 chars) | **Yes** | `AAACJ8901L` |
| `tan` | Text (10 chars) | No | `PNEJ01234F` (Required for Section 194C TDS deduction) |
| `msme_reg_no` | Text | **Yes** | `UDYAM-MH-26-0012345` (Critical for mandatory 45-day payment tracking) |
| `msme_category` | Enum | **Yes** | `MICRO` \| `SMALL` \| `MEDIUM` \| `LARGE_NON_MSME` |
| `bank_name` | Text | **Yes** | HDFC Bank / State Bank of India |
| `bank_account_no` | Text | **Yes** | `50200012345678` |
| `bank_ifsc` | Text (11 chars) | **Yes** | `HDFC0000123` |
| `credit_period_days`| Number | **Yes** | `30` (Must not exceed 45 days for MSME vendors) |

---

### Master 3: Item Master (Raw Materials, Sub-Assemblies, Machines, & Spares)
*Captures all inventory categories across Aguatech's manufacturing & trading portfolio.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `item_code` | Text (Unique) | **Yes** | `RM-STL-PLT-12MM`, `HYD-CYL-100X600`, `MHE-STK-20-60`, `TRD-HPT-2500` |
| `item_name` | Text | **Yes** | Mild Steel Plate 12mm IS 2062 Grade / Full Electric Stacker 2.0T 6.0Mtr / China Dingli Scissor Lift |
| `item_type` | Enum | **Yes** | `RAW_MATERIAL` \| `SUB_ASSEMBLY` \| `MANUFACTURED_EQUIPMENT` \| `TRADING_EQUIPMENT` \| `SPARE_PART` |
| `hsn_sac_code` | Number | **Yes** | `7208` (Steel Plates), `8412` (Hydraulic Cylinders), `8427` (Forklifts & Stackers), `8428` (Goods Lifts) |
| `uom` | Enum | **Yes** | `KGS` \| `MTR` \| `NOS` \| `SET` \| `LTR` |
| `gst_rate_percent` | Number | **Yes** | `18` (Standard for MHE machinery & hydraulics) |
| `purchase_price` | Decimal | **Yes** | Standard purchase cost / last PO landing rate |
| `selling_price` | Decimal | No | List price / standard catalog quote price |
| `min_reorder_level`| Number | **Yes** | Stock safety trigger (e.g. 500 Kgs steel, 4 Nos hydraulic power packs) |
| `lead_time_days` | Number | **Yes** | Supplier manufacturing lead time in days |
| `default_warehouse`| Text | **Yes** | `Wagholi Plant Main Stores` \| `Steel Yard` \| `Assembly Floor` |

**Aguatech Item Categories Breakdown:**
1. **Raw Material (RM)**: Steel Plates (5mm to 25mm), Channels (ISMC 100/150/200), Hollow Sections (RHS/SHS), Honed Seamless Tubes, Chrome Plated Shafts.
2. **Hydraulic Assemblies (HYD)**: 24V DC / 415V AC Power Packs, Dual Action Cylinders, Solenoid Directional Valves, Seal Kits, Throttle Check Valves.
3. **Electrical & Electronics (ELE)**: Curtis Transistor Controllers, Emergency Stop Switches, Traction Dry Batteries, Intelligent Chargers, Wiring Looms.
4. **Custom Manufactured Machinery (MFG)**: Custom Goods Lifts, Double Pantograph Lift Tables, Die Loaders, Electric Heavy Duty Stackers.
5. **Standard OEM / Dealership / China Import Machinery (TRD)**: Dingli / Stackon Scissor Platforms, Standard 2.5T Hand Pallet Trucks, High Lift Pallet Trucks (modified with custom forks or attachments per order).
6. **Post-Sales Spares (SPR)**: PU Load Rollers, Steering Wheels, Hydraulic Oil (Servo Enklo 68), Replacement Seal Kits.

---

### Master 4: Bill of Materials (BOM) & Routing Master
*Defines child material consumption and manufacturing routing operations for standard & customized machinery.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `parent_fg_code` | Text | **Yes** | `MHE-STK-20-60` (Full Electric Stacker 2.0T / 6.0Mtr) |
| `child_item_code` | Text | **Yes** | `RM-STL-PLT-16MM` (Base Chassis Plate) |
| `quantity_per_unit`| Decimal | **Yes** | `42.50` |
| `child_uom` | Text | **Yes** | `KGS` |
| `scrap_factor_percent`| Decimal | No | `3.0` (3% burning / cutting allowance) |
| `operation_stage` | Enum | **Yes** | `FABRICATION` \| `MACHINING` \| `HYDRAULIC_PIPING` \| `ELECTRICAL_WIRING` \| `PAINTING` \| `ASSEMBLY` |
| `is_custom_addon` | Boolean | **Yes** | `FALSE` (Standard BOM) or `TRUE` (Client Custom Modification) |

---

### Master 5: Chart of Accounts (COA) Ledger Master
*Classification of ledgers according to Indian Accounting Standards and FlowERP FICO architecture.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `ledger_code` | Text (Unique) | **Yes** | `ACC-1002`, `ACC-2001`, `ACC-3001`, `ACC-4001`, `ACC-5001` |
| `ledger_name` | Text | **Yes** | HDFC Bank Current A/c 502000348821 / Machinery Sales 18% / Factory Electricity |
| `account_group` | Enum | **Yes** | `BANK_ACCOUNTS` \| `CASH_IN_HAND` \| `SUNDRY_DEBTORS` \| `SUNDRY_CREDITORS` \| `DIRECT_EXPENSES` \| `INDIRECT_EXPENSES` \| `DIRECT_INCOME` \| `DUTIES_AND_TAXES` \| `PROVISIONS_PAYABLES` \| `FIXED_ASSETS` |
| `parent_group` | Text | **Yes** | Current Assets / Current Liabilities / Direct Costs / Overhead |
| `opening_balance` | Decimal | **Yes** | Amount as of cut-over date |
| `balance_type` | Enum | **Yes** | `DEBIT` (Assets, Expenses) \| `CREDIT` (Liabilities, Equity, Incomes) |

---

### Master 6: Capital Fixed Asset Register Master
*Captures capital machinery, factory equipment, and dual-book depreciation schedules.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `asset_tag` | Text (Unique) | **Yes** | `FA-CNC-2026-001`, `FA-WELD-004`, `FA-CAD-WS-02` |
| `asset_description`| Text | **Yes** | High-Precision Hydraulic Press Brake 200T / Dell Precision 5820 3D CAD Workstation |
| `asset_category` | Enum | **Yes** | `PLANT_AND_MACHINERY` \| `IT_AND_COMPUTERS` \| `FACTORY_BUILDINGS` \| `VEHICLES` \| `OFFICE_EQUIPMENT` |
| `acquisition_date` | Date (YYYY-MM-DD) | **Yes** | `2024-04-15` |
| `acquisition_cost` | Decimal | **Yes** | `2850000.00` |
| `useful_life_years`| Number | **Yes** | `15` (Machinery) or `3` (Computers) per Schedule II Companies Act |
| `depreciation_rate_percent`| Decimal | **Yes** | `15.00` (% per annum under WDV / SLM) |
| `depreciation_method`| Enum | **Yes** | `WDV` (Written Down Value) \| `SLM` (Straight Line Method) |
| `depreciation_start_date`| Date | **Yes** | `2024-04-15` |
| `accumulated_depreciation_opening`| Decimal | **Yes** | Total depreciation claimed in old ERP up to cut-over date |
| `net_book_value_opening`| Decimal | **Yes** | Acquisition Cost minus Accumulated Depreciation |
| `location_plant` | Text | **Yes** | `Wagholi Plant - Bay 1 Fabrication` |
| `assigned_department`| Text | **Yes** | `Production Machine Shop` \| `Design CAD Office` |

---

### Master 7: Post-Sales AMC Contracts & Machine Warranties Master
*Customer fleet contracts, active equipment warranties, and preventive maintenance commitments.*

| Column Header | Data Type | Mandatory | Description / Example |
| :--- | :--- | :--- | :--- |
| `contract_no` | Text (Unique) | **Yes** | `AMC-2026-001`, `AMC-2026-002` |
| `customer_name` | Text | **Yes** | Emerson Process Management / Asian Paints Ltd |
| `contract_type` | Enum | **Yes** | `COMPREHENSIVE` (Spares + Labour) \| `NON_COMPREHENSIVE` (Labour Only) \| `PREVENTIVE_QUARTERLY` |
| `fleet_covered` | Text | **Yes** | `2x Electric Stackers (AG-STK-01, 02) + 1x Goods Lift 2T` |
| `start_date` | Date (YYYY-MM-DD) | **Yes** | `2026-01-01` |
| `expiry_date` | Date (YYYY-MM-DD) | **Yes** | `2026-12-31` |
| `contract_value_inr`| Decimal | **Yes** | `185000.00` |
| `scheduled_pm_visits`| Number | **Yes** | `4` (Quarterly preventive checks) |
| `sla_response_hours`| Number | **Yes** | `4` (4 hours on-site breakdown response) |
| `billing_cycle` | Enum | **Yes** | `ANNUAL_ADVANCE` \| `QUARTERLY_ADVANCE` \| `HALF_YEARLY` |
| `payment_recovery_status`| Enum | **Yes** | `ACTIVE_PAID` \| `PENDING_INVOICE` \| `OVERDUE` |

---

## 3. Cut-Over Opening Balances (The Switchover Protocol)

To switch to FlowERP without carrying over thousands of legacy raw journal entries, execute the **Cut-Over Switchover Procedure**:

### Step 1: Fix the Cut-Over Date
- Recommended: End of the current month (e.g., **31st October 2026** or **30th November 2026**).
- Lock the old ERP (Tally / Udyog) to prevent retrospective voucher edits.

### Step 2: Extract & Post General Ledger Opening Balances
Extract the **Trial Balance Closing Figures** as of the cut-over date from your old ERP:
```
Total Debit Openings  = Total Credit Openings
Difference (if any)   = Routed to "Opening Balance Suspense Ledger" for audit reconciliation
```

### Step 3: Extract & Upload Unpaid Customer Invoices (Open Debtors)
Instead of a single lump sum, upload each pending unpaid invoice:
- `Invoice No`
- `Invoice Date`
- `Customer Name`
- `Gross Value`
- `Pending Receivable Balance (₹)`
- `Due Date`
*This ensures FlowERP automated WhatsApp & Email payment reminders trigger accurately.*

### Step 4: Extract & Upload Unpaid Vendor Bills (Open Creditors)
- `Vendor Bill No`
- `Bill Date`
- `Vendor Name`
- `Original Bill Amount`
- `Pending Payable Balance (₹)`
- `MSME Priority Flag` (ensures compliance with the 45-day statutory payment window).

### Step 5: Conduct Physical Inventory Count & Stock Valuation
On the cut-over weekend:
1. Conduct physical count of all raw steel, hydraulic components, electric controllers, and finished/dealership machines.
2. Enter the verified count into the **FlowERP Physical Stock Opening Voucher**:
   - `Item Code`
   - `Warehouse / Location`
   - `Physical Count Qty`
   - `Valuation Rate (FIFO / Weighted Average)`
   - `Total Value`
3. The total inventory valuation is debited to **Inventory In Hand (Asset)** with the credit offset to **Stock Opening Balance Reserve**.

---

## 4. Aguatech Manufacturing & Modified Ready Products Workflow

Aguatech frequently supplies machines in two primary streams:
1. **Direct Dealership / Import Resale (Stackon, Dingli, China Imports)**: Procured from OEM, stored in finished goods warehouse, and dispatched directly under Form GST INV-1.
2. **Ready Machine Custom Modification**: Standard Hand Pallet Trucks, High Lift Table Lifters, or Scissor Trolleys purchased from OEM/dealership, then modified on the shop floor with:
   - Custom fork lengths / widths.
   - Flame-proof electrical enclosures.
   - Dual-pantograph height extensions.
   - Heavy-duty polyurethane rollers or customized load platforms.

### Step-by-Step FlowERP Modified Machinery Handling:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. INWARD OEM BASE MACHINE                                             │
│    • Inward standard machine (e.g. Dingli High Table Lift / Pallet)    │
│    • Log serial number into Raw Machine Inventory                      │
├────────────────────────────────────────────────────────────────────────┤
│ 2. CREATE PRODUCTION WORK ORDER / JOB CARD                             │
│    • Select Parent Item: Custom High Table Lift                        │
│    • Input Materials:                                                  │
│      - 1x Standard Base Machine (from TRD Inventory)                   │
│      - Custom fabrication steel plates / extension brackets            │
│      - Additional hydraulic safety valve / hose kits                   │
│    • Assign to Shop Floor Team (Wagholi Plant)                         │
├────────────────────────────────────────────────────────────────────────┤
│ 3. SHOP FLOOR EXECUTION & STAGE ROUTING                                │
│    • Stage 1: Disassembly & Chassis Modification                       │
│    • Stage 2: Machining & Precision Fitting                            │
│    • Stage 3: Hydraulic Piping & Pressure Testing                      │
│    • Stage 4: Industrial Polyurethane Painting                         │
├────────────────────────────────────────────────────────────────────────┤
│ 4. QUALITY & PDI LOAD TESTING                                          │
│    • 125% Dynamic & Static Load Test on Shop Floor                     │
│    • Measure hydraulic pressure drop over 15 minutes                   │
│    • Issue Digital PDI Quality Certificate signed by Quality Head       │
├────────────────────────────────────────────────────────────────────────┤
│ 5. FINISHED GOODS RECEIPT & COMMERCIAL DISPATCH                        │
│    • Output to Finished Goods Inventory as Custom S/N Equipment        │
│    • Generate GST Tax Invoice + Rule 55 Delivery Challan               │
│    • Auto-generate Machine Warranty Certificate & AMC Contract Option  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Migration Checklist & Action Plan

- [ ] **Step 1**: Export Customer & Vendor master data from Tally / Udyog ERP to Excel.
- [ ] **Step 2**: Cleanse data (format 15-digit GSTINs, 10-digit mobile numbers, verify MSME registration numbers).
- [ ] **Step 3**: Assign sales engineers (`Yogesh Patil`, `Pratiksha Chafe`, `Yogiraj Burase`) to each customer account.
- [ ] **Step 4**: Export Material Master and group items into RM, Hydraulics, Electrical, OEM Trading, and Finished Machinery.
- [ ] **Step 5**: Conduct weekend physical stock count at Wagholi plant; reconcile differences against old ERP.
- [ ] **Step 6**: Upload Cut-Over Trial Balance Opening Balances, Open Debtors, Open Creditors, and Fixed Asset Register.
- [ ] **Step 7**: Go-Live on FlowERP; live quotation generation, shop floor job card tracking, and GST invoicing active.

---
*Prepared by FlowERP Enterprise Systems Engineering for Aguatech Material Handling.*

