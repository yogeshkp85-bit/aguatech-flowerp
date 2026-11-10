# AGUATECH FlowERP — Complete Enterprise Operational Manual & User SOP

> **Manual Code:** AG-FLOW-ERP-SOP-2026-V2  
> **Enterprise:** Aguatech Engineers Pvt. Ltd. / Aguatech Manufacturing Plant (Wagholi, Pune)  
> **Target Audience:** All Department Staff (Management, Sales, Production, Quality, Stores, Accounts, Service & Admin)  
> **Scope:** End-to-End Operational Documentation covering all 16 System Modules, Submodules, Tab Headers, Masters, Entry Passports & Configurations  

---

## TABLE OF CONTENTS

1. [CHAPTER 1: Introduction, System Architecture & Navigation Guide](#chapter-1-introduction-system-architecture--navigation-guide)
2. [CHAPTER 2: Master Data Hub (Creating & Managing All 11 Enterprise Masters)](#chapter-2-master-data-hub-creating--managing-all-11-enterprise-masters)
3. [CHAPTER 3: Inbound Lead Ingestion & Omnichannel Engine](#chapter-3-inbound-lead-ingestion--omnichannel-engine)
4. [CHAPTER 4: B2B Industrial Sales CRM & Pipeline Management](#chapter-4-b2b-industrial-sales-crm--pipeline-management)
5. [CHAPTER 5: WhatsApp AI Desk & Technical Qualifier](#chapter-5-whatsapp-ai-desk--technical-qualifier)
6. [CHAPTER 6: Engineering Proposals & Dynamic CPQ Quotations](#chapter-6-engineering-proposals--dynamic-cpq-quotations)
7. [CHAPTER 7: Sales Orders & Commercial Billing Hub (SO, GST Invoices, Challans & Audit Delete)](#chapter-7-sales-orders--commercial-billing-hub)
8. [CHAPTER 8: Procurement & Purchase-to-Pay (P2P - RFQ, PO & GRN Match)](#chapter-8-procurement--purchase-to-pay-p2p)
9. [CHAPTER 9: Manufacturing & Production Planning (The Complete Shop-Floor Journey)](#chapter-9-manufacturing--production-planning-the-complete-shop-floor-journey)
10. [CHAPTER 10: Central Inventory, Stock Valuation & Machine Serial Tracking](#chapter-10-central-inventory-stock-valuation--machine-serial-tracking)
11. [CHAPTER 11: Quality Assurance & Pre-Dispatch Inspection (QM / PDI 125% Load Testing)](#chapter-11-quality-assurance--pre-dispatch-inspection-qm--pdi)
12. [CHAPTER 12: Warranty Desk & Annual Maintenance Contracts (AMC)](#chapter-12-warranty-desk--annual-maintenance-contracts-amc)
13. [CHAPTER 13: Financial Accounting, Ledgers & Gate Control (FICO 7 Tabs)](#chapter-13-financial-accounting-ledgers--gate-control-fico-7-tabs)
14. [CHAPTER 14: MIS & Executive Discussion Reports Hub](#chapter-14-mis--executive-discussion-reports-hub)
15. [CHAPTER 15: Visual Automation Canvas](#chapter-15-visual-automation-canvas)
16. [CHAPTER 16: User Management, Role Authorization (RBAC) & System Settings](#chapter-16-user-management-role-authorization-rbac--system-settings)
17. [CHAPTER 17: Step-by-Step Quick Reference Cheat Sheets for Daily Work](#chapter-17-step-by-step-quick-reference-cheat-sheets-for-daily-work)

---

## CHAPTER 1: Introduction, System Architecture & Navigation Guide

### 1.1 What is Aguatech FlowERP?
Aguatech FlowERP is the centralized digital nerve center for **Aguatech Engineers Pvt. Ltd.** It connects every department of our material handling and lifting machinery manufacturing business into a continuous real-time flow:

```
[Inbound Buyer Inquiry]
          │
          ▼
[Sales Engineer Assigned $\to$ Quotation AEPL/26/... Created]
          │
          ▼
[Sales Order Confirmed $\to$ Project Number PR/26-27/... Allocated]
          │
          ▼
[BOM Pick-up $\to$ Store Issue Voucher IP $\to$ Wagholi Central Store Deducted]
          │
          ▼
[Shop Floor Fabrication / Assembly Job Cards]
          │
          ▼
[Production Output Voucher OP $\to$ Machine S/N Generated]
          │
          ▼
[125% Overload Proof Testing $\to$ PDI Certificate QC/26-27/...]
          │
          ▼
[Commercial Billing $\to$ GST Tax Invoice + Rule 55 DC + Security Gate Pass]
          │
          ▼
[Accounts General Ledger Posted $\to$ 12-Month Warranty & AMC Schedule Active]
```

### 1.2 Top Navigation Header (Global Controls)
At the very top of your screen, you will always see the system status bar:
* **Gmail Watch Status:** Shows `ACTIVE` when the background IMAP scanner is polling `aguatechengineers@gmail.com` every 30 seconds.
* **WhatsApp Engine:** Shows `READY` for conversational customer qualification.
* **Round-Robin Ingestion:** Shows `AUTO` when new leads are automatically distributed equally among sales engineers.
* **Safe Testing Mode:** Shows `SIMULATION` during trial periods (emails & SMS are safely logged without charging live gateways) or `LIVE PRODUCTION`.
* **Total Leads & Speed-to-Lead:** Displays live company leads count and response time (targeted `< 60s`).
* **Active User Profile:** Top-right corner displays your name, assigned department, and role badge (`ADMIN`, `MANAGER`, `SALES`, `ACCOUNTS`, `DESIGN`, `PRODUCTION`, `SERVICE`).
* **Switch Active Role Pill:** Allows authorized managers and administrators to preview the exact screen perspective of any sales rep or department.

### 1.3 Left Sidebar Navigation
The left sidebar organizes all 16 enterprise modules into 5 logical clusters:
1. **Lead Ingestion & AI Sales:** Lead Ingestion Engine, B2B Sales CRM, WhatsApp AI Desk, Team Schedule & Calendar.
2. **Supply Chain & Manufacturing:** Master Data Hub, Sales Orders & Invoicing, Procurement (P2P), Manufacturing & BOM, Inventory & Serial Nos.
3. **Quality, Finance & Service:** Quality & PDI (QM), Warranty & AMC Desk, Financial & Accounts (FICO), MIS & Financial Reports, Visual Zapier Canvas.
4. **Access Control & Enterprise Roles:** User Management & Access Authorization.
5. **Plant Location Badge:** Bottom-left indicates active plant operations: `Aguatech Plant (Tier-1 MHE Industrial Hub, Wagholi, Pune)`.

---

## CHAPTER 2: Master Data Hub (Creating & Managing All 11 Enterprise Masters)

> **Navigation:** Click **"Master Data Hub"** in the sidebar.  
> **Purpose:** Master data contains the permanent records that all transactions reference. If a master is created properly once, every quotation, bill, store issue voucher, and invoice will autofill accurately with zero typing errors.

### 2.1 Product Master (Machinery & Standard Equipment)
* **What it stores:** All machines manufactured or traded by Aguatech (e.g., Hydraulic Goods Lifts, Scissor Lifts, Electric Stackers, Hand Pallet Trucks, Cranes).
* **How to create a new Product Master entry:**
  1. Click **"New Product Master"** button.
  2. **Item Code (Model Ref):** Enter unique model code (e.g. `PRD-EGL-05T` or `AEPL-HPT-25`).
  3. **Equipment Name:** Full commercial title (e.g. `Electro-Hydraulic Goods Lift 0.5T`).
  4. **Category:** Select from dropdown: `GOODS_LIFT`, `SCISSOR_LIFT`, `PALLET_TRUCK`, `STACKER`, `CRANE`, `TRADING_EQUIPMENT`.
  5. **HSN Code:** Enter 8-digit GST tariff code (typically `84281019` for goods lifts, `84271000` for electric stackers, `84279000` for manual trucks).
  6. **GST Rate (%):** Default is `18.0%`.
  7. **Base Price (Ex-Works):** Standard baseline selling price (e.g. `₹4,20,000`).
  8. **Unit of Measure (UOM):** Usually `Unit` or `Nos`.
  9. **Technical Specifications (JSON/Text):** Enter standard platform size (1.2m x 1.2m), travel height (4.2m), motor horsepower (3 HP), power supply (415V 3-Phase).
  10. Click **"Save Product Master"**.

### 2.2 Spare Part Master (Components & Replacement Spares)
* **What it stores:** High-turnover maintenance spares, hydraulic seals, polyurethane wheels, contactor switches, push buttons.
* **Fields to Fill:**
  * **Part Code:** Unique internal code (e.g. `SPR-WHL-PU80`).
  * **Part Description:** (e.g. `Tandem Polyurethane Load Roller Wheel 80x70mm`).
  * **Compatible Machinery:** (e.g. `Hand Pallet Truck 2.5T, Walkie Stacker`).
  * **Unit Cost:** What Aguatech pays to procure it (e.g. `₹450`).
  * **Selling Price:** Retail replacement price in AMC or repair tickets (e.g. `₹850`).
  * **Shelf Location:** Physical rack in Wagholi Central Store (e.g. `Rack B, Bin 04`).

### 2.3 Customer Master (Sundry Debtors)
* **What it stores:** Corporate buyers, multinational factories, warehouse operators.
* **Fields to Fill:**
  * **Company Legal Name:** (e.g. `Asian Paints Ltd` or `Nelson Global Products`).
  * **GSTIN (15 Digits):** Mandatory for tax invoicing (e.g. `24AAACT2727Q1Z5`). System auto-detects state code (`24` = Gujarat, `27` = Maharashtra).
  * **PAN Number:** 10 digits (e.g. `AAACT2727Q`).
  * **TAN Number:** Tax deduction account number if customer withholds tax.
  * **Primary Billing Address & State:** Official corporate registered address.
  * **Factory / Shipping Delivery Addresses:** Site locations where machines must be dispatched and commissioned.
  * **Primary Contact Person:** Name, mobile number, and official email ID.

### 2.4 Vendor Master (Sundry Creditors & Suppliers)
* **What it stores:** Steel plate mills, hydraulic power pack manufacturers, motor vendors, fast-moving hardware suppliers.
* **Fields to Fill:**
  * **Vendor Code:** (e.g. `VEND-001`).
  * **Supplier Name:** (e.g. `Tata Steel Ltd`, `Rexroth Bosch Hydraulics`, `Wipro Infrastructure`).
  * **Category:** `STEEL`, `HYDRAULICS`, `ELECTRICAL`, `FASTENERS`, `MOTORS`.
  * **GSTIN & PAN:** For Input Tax Credit (ITC) claiming.
  * **MSME Registration Number:** (e.g. `UDYAM-MH-12-0045123`).
  * **MSME Enterprise Category:** Select `MICRO`, `SMALL`, or `MEDIUM`.
    > [!IMPORTANT]
    > Under Section 43B(h) of the Income Tax Act, all payments to Micro and Small vendors must be cleared within **45 days**. Tagging this properly triggers automated due-date reminders in the Accounts module.
  * **Payment Terms:** (e.g. `30 Days Credit from MRN` or `100% Advance`).
  * **Bank Account & IFSC:** For direct RTGS/NEFT payment voucher transfers.

### 2.5 Employee Master
* **What it stores:** Sales engineers, design draftsmen, shop floor supervisors, quality inspectors, service technicians.
* **Fields to Fill:** Employee Code (`EMP-001`), Full Name, Department (`SALES`, `PRODUCTION`, `QUALITY`, `SERVICE`, `ACCOUNTS`, `DESIGN`), Mobile Number, Official Email, Base Salary, Status (`ACTIVE`).

### 2.6 Workstation Master (Shop-Floor Work Centers)
* **What it stores:** Physical manufacturing centers in Wagholi Plant:
  1. `WS-01`: CNC Plasma & Profile Cutting Bed (Capacity: 4 masts/day).
  2. `WS-02`: MIG Heavy Fabrication & Welding Bay (Capacity: 3 lifts/day).
  3. `WS-03`: Shot Blast & Polyurethane Paint Booth (Capacity: 4 units/day).
  4. `WS-04`: Hydraulic Power Pack & Cylinder Assembly Bench.
  5. `WS-05`: Electrical Panel Wiring & Switchgear Bench.
  6. `WS-06`: 125% Proof Load Testing Pit & Final PDI Rig.

### 2.7 Other Supporting Masters
* **UOM Master:** NOS, SET, MTR, KGS, LOT, LTR, PAIR.
* **Payment Terms Master:** Standard commercial terms (e.g. `50% Advance with PO, 50% Against Proforma before Dispatch`).
* **Delivery Terms Master:** `Ex-Works Wagholi Pune`, `FOR Destination (Freight Extra)`, `CIF Nhava Sheva Port`.
* **Transporter Master:** VRL Logistics, SafeXpress, TCI Freight, Aguatech Dedicated Mahindra Bolero Fleet.
* **HSN & GST Tax Master:** Pre-mapped 18% CGST/SGST and 12% spares slabs.
* **Warehouse Location Master:** Wagholi Central Store (Bay A - Raw Materials, Bay B - Bought-Out Hydraulics, Finished Goods Yard).

---

## CHAPTER 3: Inbound Lead Ingestion & Omnichannel Engine

> **Navigation:** Click **"Lead Ingestion & Portal"** in the sidebar.  
> **Role Access:** System Administrators and Sales Managers. (Hidden or read-only for field engineers).

### 3.1 How the Free Autonomous Gmail Scraper Works
* **Monitored Mailbox:** `aguatechengineers@gmail.com`
* **Technology:** 100% free background IMAP polling every 30 seconds. Zero API costs.
* **What it extracts:**
  * Official IndiaMART email notifications (`BuyLead for Hydraulic Goods Lift`, `Buyer Contact Details`).
  * TradeIndia inquiry alerts.
  * Direct customer emails sent to `aguatechengineers@gmail.com` or CC'd to `marketing@aguatech.in`.
* **Data Parsing:** The engine automatically parses the buyer's real name, company name, telephone/WhatsApp number, city, required equipment, quantity, and probable project budget.

### 3.2 IndiaMART Direct API Connector
* Enter your IndiaMART Seller Mobile (`7030914657`) and CRM Key.
* Clicking **"Fetch Live & Backdated IndiaMART BuyLeads"** pulls the latest 30 to 90 days of buyer inquiries directly from the IndiaMART server.

### 3.3 How to Manually Record Direct Contact / Reference Leads
When an inquiry arrives via telephone, personal networking, or a recommendation from an existing customer:
1. Click **"+ Record Direct / Reference Lead"** button.
2. **Lead Source Channel:** Select `Customer Reference / Recommendation` or `Direct Networking / Personal Contact`.
3. **Referred By / Contact Network:** Enter who recommended us (e.g. `Mr. Nalavade - Asian Paints`).
4. **Customer / Company Name:** (e.g. `Asian Paints Ltd` or `SP Ultraflex`).
5. **Contact Person & Phone Number:** Enter buyer's direct mobile number.
6. **Product & Machinery Scope:** (e.g. `Electro-Hydraulic Goods Lift 2.0T (Platform 2x2m, Height 6.5m)`).
7. **Quotation Ref No. & Backdate Support:** Enter existing reference if already discussed (e.g. `AEPL/26/CE-0358`) or leave blank for automatic generation.
8. **Expected PO Value (₹):** Enter estimated commercial value.
9. **Assign Sales Engineer:** Choose which sales engineer is responsible (`Yogiraj Burase`, `Pratiksha Chafe`, `Yogesh Patil`).
10. Click **"+ Register Direct / Reference Lead"**.

### 3.4 Automated Age-Differentiated Lead Processing
The system automatically applies smart rules based on inquiry age:
* **Fresh Inquiries (< 60 Days Old):** The system automatically drafts a personalized **First Technical Specs & Questionnaire** to qualify the site dimensions, platform size, and power supply.
* **Old Leads (> 60 Days Old):** The system groups them under **"2026 Fresh Introduction & All Catalogs Update"**, sending a refresh broadcast to reconnect with past buyers.

---

## CHAPTER 4: B2B Industrial Sales CRM & Pipeline Management

> **Navigation:** Click **"B2B Sales CRM"** in the sidebar.  
> **Role Access:** Sales Engineers, Sales Managers, Managing Directors.

### 4.1 The 7 Pipeline Stages
Every machine deal moves through 7 clear stages:
1. `New Inquiries`: Fresh leads ingested from Gmail or entered manually.
2. `Contacted`: Sales rep has called or sent an introductory message.
3. `Specs Qualified`: Platform dimensions, capacity, pit depth, travel height, and electrical requirements confirmed.
4. `Quotation Prepared`: Formal engineering proposal generated.
5. `Negotiation`: Commercial discussions on price, payment terms, or freight.
6. `Order Won (PO)`: Customer has issued the Purchase Order.
7. `Lost / Closed`: Competitor chosen, project cancelled, or budget dropped.

### 4.2 Cadence & Follow-Up Mechanism
* **Auto Follow-Up:** System sends automated reminder emails every 3 days asking if the client has questions about the proposal.
* **Manual Follow-Up:** Sales engineer sets a target date (e.g. `2d`, `5d`, `7d`).
  * If today is before the target date: Badge shows green (e.g. `Due in 2d`).
  * If target date has passed without update: Badge turns red (e.g. `⚠️ Overdue (2d)`), alerting the sales manager.

### 4.3 My Leads vs All Staff Filter
* Sales reps click **"My Leads"** to focus solely on their assigned opportunities.
* Managers click **"All Staff"** to review the performance of the entire sales force.

---

## CHAPTER 5: WhatsApp AI Desk & Technical Qualifier

> **Navigation:** Click **"WhatsApp AI Desk"** in the sidebar.  
> **Purpose:** Handles inbound WhatsApp messages on our official business line (`+91-7030914657`), using AI to extract technical specifications.

### 5.1 How It Works
* When a customer sends a message (e.g., *"Need a 1-ton scissor lift with 4-meter lift height for factory in Chakan"*), the AI Assistant reads the message, compares it against our technical catalog, and extracts:
  * Equipment: `Scissor Lift`
  * Rated Capacity: `1000 kg`
  * Lift Height: `4.0 Meters`
  * Location: `Chakan, Pune`
* The AI replies with standard platform options and creates a pre-qualified lead ready for the sales engineer to quote.

---

## CHAPTER 6: Engineering Proposals & Dynamic CPQ Quotations

> **Navigation:** Click **"Sales Orders & Invoicing"** $\to$ Tab **"Quotations"** (or **"Engineering Proposals"**).  
> **Purpose:** Create, print, and email formal industrial machine proposals.

### 6.1 Creating a New Engineering Proposal Step-by-Step
1. Click **"+ New Quotation"** button.
2. **Customer / Company Selection:** Start typing the buyer's name; it will autofill from Customer Master.
3. **Quotation Number:** Automatically generated in sequence (e.g. `AEPL/26/CE-0358` or `AEPL-26-BE-0027`).
4. **Base Machine Model:** Select standard unit from Product Master (e.g. `Electro-Hydraulic Goods Lift 0.5T`).
5. **Custom Scope / Site Modifications:** Enter customer-specific engineering details (e.g. *"Platform size enlarged to 1500x1500mm, dual wire rope safety fall arrestor, flameproof push button stations"*).
6. **Quantity & Unit Price:** Enter unit quantity and base price.
7. **GST Split:** System automatically computes Taxable Amount, CGST (9%), SGST (9%), or IGST (18%) and Grand Total.
8. **Commercial Terms:** Advance payment terms, warranty period (12 months), delivery period (3-4 weeks Ex-Works Wagholi).
9. Click **"Save Proposal"**.

### 6.2 Printing and Submitting
* Click **"Print"** to render a formal, client-ready proposal with Aguatech header, technical specifications, dimensional drawings, and commercial terms.
* Click **"Submit"** to mark the proposal as officially sent to the customer.
* Click **"1-Click Convert to Sales Order"**: When the client issues a PO, clicking this button immediately creates a Confirmed Sales Order and Project Number with zero re-typing.

---

## CHAPTER 7: Sales Orders & Commercial Billing Hub

> **Navigation:** Click **"Sales Orders & Invoicing"** in the sidebar.  
> **Purpose:** Manages the entire commercial lifecycle from confirmed orders to GST invoices, delivery challans, and deletion audit logs.

### 7.1 Tab 1: Confirmed Sales Orders (SO)
* Displays all active production contracts.
* **Project Number Generation:** Every confirmed machine receives a unique project tracking code:
  $$\text{Format: } \mathbf{PR/26-27/0102|00001}$$
  * `PR`: Project
  * `26-27`: Financial Year 2026-2027
  * `0102`: Sales Order sequence number
  * `00001`: Individual machine unit number in that order
* **Production Status Badge:** Displays `PENDING_MRP`, `UNDER_MFG`, or `READY_FOR_PDI`.

### 7.2 Tab 2: GST Tax Invoices (Form GST INV-1 Compliant)
* Formats statutory tax invoices (e.g. `AG/INV/2026-27/001`).
* **Fields:** Buyer GSTIN, State Code, HSN Code (8428/8427), Taxable Value, CGST/SGST/IGST breakdown, Transporter Name, Vehicle Number, LR Number, and E-Way Bill Number (`281098451290`).
* Click **"View / Print"** to produce the official 3-copy tax invoice (Original for Recipient, Duplicate for Transporter, Triplicate for Supplier).

### 7.3 Tab 3: Delivery Challans (Rule 55 - Capital Goods Transport)
* Used for moving machinery to client site before invoice generation, or for inter-plant transfers and demo units.
* Accompanies the delivery truck to pass highway RTO and GST transit checkpoints.

### 7.4 Tab 4: Audit Register (Deleted Records Log)
* Whenever any user deletes a quotation, sales order, invoice, delivery challan, or production voucher, the system prevents silent deletion.
* A mandatory **Audit Deletion Modal** prompts the user to select a reason:
  * `TEST_DEVELOPMENT_CLEANUP` (Test entry created during development)
  * `SPECIFICATION_MISTAKE` (Error in engineering dimensions or pricing)
  * `CUSTOMER_CANCELLED` (Customer amended their purchase order)
  * `DUPLICATE_ENTRY` (Duplicate record logged accidentally)
* The Audit Register permanently logs the deleted document number, party name, amount, deletion reason, user name, and exact timestamp.

---

## CHAPTER 8: Procurement & Purchase-to-Pay (P2P)

> **Navigation:** Click **"Procurement (P2P)"** in the sidebar.  
> **Purpose:** Raw material requisitions, vendor purchase orders, goods inward receipts, and 3-way matching.

### 8.1 Vendor RFQ & Quotation Comparison
* Generate RFQs for raw steel plates (IS 2062), hydraulic power packs, Rexroth valves, cylinders, and polyurethane wheels.
* Send to multiple vendors (e.g. Tata Steel, Jindal, Essar) and record quotation rates to choose the most cost-effective supplier.

### 8.2 Creating a Purchase Order (PO)
1. Click **"+ New Purchase Order"**.
2. Select Vendor from Vendor Master.
3. PO Number auto-generated (e.g. `PO/26-27/0102`).
4. Add line items: Item Name, Grade, Quantity, Unit Rate, GST %.
5. Payment terms auto-populated (e.g. `30 Days Credit`).
6. Click **"Authorize PO"**.

### 8.3 Goods Receipt Note (GRN / Inward Gate Entry)
* When the supplier's truck arrives at the Wagholi Plant security gate:
  1. Open the PO and click **"Generate GRN"**.
  2. Enter Received Quantity, Vendor Delivery Challan No., and Inward Date.
  3. Clicking **"Confirm GRN"** automatically updates stock in Wagholi Central Store and creates an inward bill for the accounts department.

### 8.4 3-Way Match Verification
Accounts verifies that **Vendor PO Price** $\Longleftrightarrow$ **GRN Inward Quantity** $\Longleftrightarrow$ **Vendor Tax Invoice** match before releasing payment.

---

## CHAPTER 9: Manufacturing & Production Planning (The Complete Shop-Floor Journey)

> **Navigation:** Click **"Manufacturing & BOM"** in the sidebar.  
> **Purpose:** Bill of Materials (BOM), Store Material Issue Vouchers (IP), Shop-Floor Job Cards, and Production Output Receipts (OP).

### 9.1 The 3 Aguatech Manufacturing Streams
Aguatech handles 3 distinct manufacturing situations:

```mermaid
flowchart TD
    subgraph Stream_A["Stream 1: 100% Custom Build"]
        A1["Custom Goods Lift Order"] --> A2["Project ID Generated"]
        A2 --> A3["Pick-Up from Sub-BOM"]
        A3 --> A4["Store Issue Voucher IP"]
        A4 --> A5["Job Cards: Cut, Weld, Wire, Paint"]
        A5 --> A6["Output Voucher OP"]
    end

    subgraph Stream_B["Stream 2: Modified Standard"]
        B1["Standard Hand Pallet Truck"] --> B2["Reserve S/N from Store"]
        B2 --> B3["Modification Sub-BOM (Extended Forks 1800mm)"]
        B3 --> B4["Store Issue Voucher IP"]
        B4 --> B5["Workshop Modification"]
        B5 --> B6["Output Voucher OP"]
    end

    subgraph Stream_C["Stream 3: Direct Dealership Trading"]
        C1["Dingli / Stackon Imported Unit"] --> C2["Vendor PO & GRN Inward"]
        C2 --> C3["Central Store Finished Goods"]
        C3 --> C4["PDI Verification"]
        C4 --> C5["Direct Dispatch"]
    end
```

---

### 9.2 Real Step-by-Step Walkthrough with a Machine Example
Let us follow the manufacturing journey of an **Electro-Hydraulic Goods Lift 0.5T (Travel 4.2m)** for **Asian Paints Ltd**:

#### Phase 1: Order Confirmation & Project Identification
* Confirmed Sales Order: `SO/26-27/0052`
* Allocated Project Number: `PR/26-27/0102|00001`
* Product ID: `PRD-EGL-05T`

#### Phase 2: Multi-Level Sub-BOM Structure
The machine is divided into 4 sub-assemblies:
1. **Mechanical Mast & Cage Structure:** ISMC 150 Channels, MS Plates 12mm, Cage Wire Mesh, Platform Chequered Plate 5mm.
2. **Hydraulic Power Unit:** 3 HP 3-Phase Electric Motor, Rexroth Gear Pump, Manifold Block, Directional Control Valve.
3. **Hydraulic Cylinder Assembly:** EN8 Hard Chrome Cylinder 60mm bore x 4200mm stroke, Polyurethane Seal Kit, High-Pressure R2 Hoses.
4. **Electrical Control Box:** Telemecanique Contactors, Limit Switches, Emergency Stop Stations, 24V DC Control Transformer.

#### Phase 3: Issuing Materials from Central Store (Input to Production - Voucher IP)
* Go to **"Manufacturing & BOM"** $\to$ Tab **"Input to Production (IP Voucher)"**.
* Voucher Number auto-generated: `IP/2627/0115`.
* Select Project Number: `PR/26-27/0102|00001`.
* Click **"Pick-Up from Sub-BOM"**:
  * The system reads the engineering BOM and populates the table with every required channel, motor, valve, and bolt.
  * Shows **Current Central Store Stock**, **Required Qty**, and **Issue Qty**.
* Click **"Confirm Issue"**:
  1. Wagholi Central Store inventory is automatically deducted.
  2. Raw material costs are transferred to **Work-In-Progress (WIP)** ledger in Accounts.
  3. Generates printable **Store Material Issue Note (IP)** slip signed by Storekeeper and Shop Floor Lead.

#### Phase 4: Shop Floor Job Cards & Routing
* The machine moves across workstations:
  * `WS-01 (CNC Plasma):` Mast channels cut to 4200mm length.
  * `WS-02 (MIG Welding):` Structural fabrication of guide mast and lift carriage.
  * `WS-04 (Hydraulics):` Cylinder and power pack pressure-tested.
  * `WS-05 (Electrical):` Control panel wired with 24V safety interlocks.
  * `WS-03 (Paint Booth):` Dual coat industrial primer + polyurethane yellow finish.

#### Phase 5: Receiving Finished Machine (Output to Production - Voucher OP)
* Go to Tab **"Output to Production (OP Voucher)"**.
* Voucher Number auto-generated: `OP/2627/0054`.
* Select Project Number: `PR/26-27/0102|00001`.
* Equipment Name: `Electro-Hydraulic Goods Lift 0.5T`.
* Allocate Machine Serial Number: `AG-EGL-2026-0045`.
* Destination Bay: `Wagholi Finished Goods Yard (Bay 2)`.
* Click **"Confirm Output Receipt"**:
  1. Removes cost from Work-In-Progress (WIP).
  2. Capitalizes machine into **Finished Goods Inventory**.
  3. Locks Machine Serial Number ready for Quality PDI testing.

---

## CHAPTER 10: Central Inventory, Stock Valuation & Machine Serial Tracking

> **Navigation:** Click **"Inventory & Serial Nos"** in the sidebar.  
> **Purpose:** Track real-time stock levels, warehouse bay locations, and individual machine serial histories.

### 10.1 Wagholi Central Store Organization
Inventory is categorized into:
* `RAW_MATERIAL`: Structural steel plates, channels, angles, round bars.
* `SUB_ASSEMBLY`: Assembled hydraulic power packs, machined cylinder tubes.
* `FINISHED_GOODS`: Ready-to-dispatch machines waiting for transport.
* `CONSUMABLE`: Welding wires, grinding wheels, PU load rollers, hardware bolts.

### 10.2 Machine Serial Number Passport
Every machine produced at Aguatech carries a unique serial number (`AG-EGL-2026-0045` or `AG-STK-2026-0038`). Clicking any serial number reveals its complete history:
* Manufacturing date & shop floor supervisor.
* Store Issue Voucher (IP) & raw material heat numbers.
* Quality PDI Certificate & 125% overload test report.
* Outward GST Invoice & Delivery Challan.
* Customer warranty expiry date and active AMC service history.

---

## CHAPTER 11: Quality Assurance & Pre-Dispatch Inspection (QM / PDI)

> **Navigation:** Click **"Quality & PDI (QM)"** in the sidebar.  
> **Purpose:** Mandatory industrial safety testing and pre-dispatch inspection certification.

### 11.1 The 125% Proof Load Hydraulic Test
Before any lifting equipment leaves the Wagholi factory, it undergoes a 125% overload proof test:
* For a 500 kg Goods Lift $\to$ Proof load tested at **625 kg**.
* For a 2500 kg Pallet Truck $\to$ Proof load tested at **3125 kg**.

### 11.2 Safety Checkpoints Inspected
1. **Hydraulic Pressure Hold:** Pressure relief valve set to 175-180 bar. Zero pressure drop over 30-minute hold.
2. **Emergency Limit Switches:** Top and bottom over-travel limit switches verified.
3. **Emergency Stop:** Immediate hydraulic cutoff within 0.1 seconds.
4. **Lifting & Lowering Speeds:** Verified within safety norms (0.08 to 0.14 m/s).
5. **Paint Thickness:** Verified with digital micron gauge (85 to 95 microns).
6. **Electrical Insulation:** 24V safety transformer and earth continuity verified.

### 11.3 Generating the Official PDI Certificate
* Click **"New PDI Certificate"**.
* Select Machine Serial Number.
* Input Inspector Name and Customer Witness Name (if third-party inspection is required).
* System validates all checkpoints and generates certificate `QC/2026-27/0088`.
* **Lockout Rule:** Without an authorized PDI certificate, the Commercial Billing module will block Delivery Challan and Invoice creation.

---

## CHAPTER 12: Warranty Desk & Annual Maintenance Contracts (AMC)

> **Navigation:** Click **"Warranty & AMC Desk"** in the sidebar.  
> **Purpose:** Post-sales customer support, preventative servicing schedules, and breakdown ticketing.

### 12.1 Automatic 12-Month Warranty Clock
* The moment a machine is marked as dispatched in Module 7, the system automatically starts a **365-day warranty countdown** tied to that machine's serial number.
* If a breakdown occurs within warranty, spare parts are issued free of charge under warranty replacement.

### 12.2 Annual Maintenance Contracts (AMC)
* **Comprehensive AMC:** Includes all quarterly preventative servicing and unlimited emergency breakdown calls, with consumables included.
* **Non-Comprehensive AMC:** Covers labour and quarterly servicing visits; spare parts are billed separately.
* **Quarterly Visit Calendar:** Automatically schedules 4 preventative maintenance visits (Q1, Q2, Q3, Q4) on the service team's calendar.

### 12.3 Service Breakdown Ticketing
* When a customer calls with a breakdown:
  1. Click **"+ New Service Ticket"**.
  2. Select Customer and Machine Serial Number.
  3. Call Type: `WARRANTY_BREAKDOWN`, `AMC_PREVENTATIVE`, or `CHARGEABLE_REPAIR`.
  4. Assign Service Engineer (e.g. `Ganesh Shinde`).
  5. SLA Response Time: System enforces 4-hour initial response.
  6. Engineer logs root cause (e.g. *"Hydraulic seal damaged due to contamination"*), parts replaced, and customer satisfaction signature.

---

## CHAPTER 13: Financial Accounting, Ledgers & Gate Control (FICO 7 Tabs)

> **Navigation:** Click **"Finance & Accounts"** in the sidebar.  
> **Tier:** Full Enterprise SAP FICO & Zoho Books equivalent layer.

### 13.1 Tab 1: Financial Statements & Analytics
* **Live Balance Sheet:** Real-time view of Total Assets (Fixed Assets NBV + Raw Steel & Spares Stock + Debtors Receivables + HDFC Bank) perfectly balanced against Total Liabilities (Creditors, MSME 45-day Payables, Accrued Power/Salaries, Net GST) and Shareholder Equity.
* **Multi-Level Profit & Loss (P&L):**
  * Displays Invoiced Machinery Revenue.
  * Less: Raw Material COGS and Direct Expenses (Heavy Factory Power MSEDCL, Consumable Stores, Inward Freight, Assembly Labour) $\to$ **Gross Manufacturing Profit**.
  * Less: Indirect Expenses (Office Rent, Administrative Salaries, Utilities, Outward Freight, Software AMC) $\to$ **Operating Profit (EBITDA)**.
  * Less: Monthly Capital Asset Depreciation $\to$ **Net P&L (Profit Before Tax)**.
* **Department Budgeting vs Actuals:** Compares monthly departmental budgets against actual spend, color-coding green (`WITHIN_BUDGET`) or red (`OVER_SPENT` alert).
* **Automated 3-Part Cash Flow:** Categorizes inflows/outflows into Operating, Investing (CapEx additions), and Financing cash flows.

### 13.2 Tab 2: Vouchers & General Ledger (Double-Entry)
* Supports all four fundamental double-entry voucher types:
  1. **PAYMENT Voucher:** Payouts to raw material suppliers, MSME vendors, or utility providers from HDFC Bank or Cash.
  2. **RECEIPT Voucher:** Inward customer advance payments or balance collections against invoices.
  3. **JOURNAL Voucher:** End-of-month adjustments, provision entries, and automated depreciation runs.
  4. **CONTRA Voucher:** Cash-to-bank deposits or bank-to-cash withdrawals for petty cash.
* Each voucher records: Voucher Number, Date, Debit Account, Credit Account, Amount, UTR/Cheque reference, and Narration.
* All vouchers support **Audit Deletion** with mandatory reason logging.

### 13.3 Tab 3: Fixed Asset Management & Dual-Book Depreciation
* **Asset Master Registry:** Tracks all capital equipment:
  * `AST-IT-001`: Dell Precision 5820 3D CAD Workstation (40% WDV).
  * `AST-IT-002`: HP ProBook 450 G10 Laptops (Pool of 4 units).
  * `AST-MCH-001`: CNC High-Definition Plasma Cutting Bed 3000x1500mm (15% WDV).
  * `AST-MCH-002`: Kemppi 400A MIG Welding Stations (3 units).
  * `AST-FRN-001`: Executive Boardroom Furniture & Acoustic Partitions (10% WDV).
  * `AST-VEH-001`: Mahindra Bolero Maxi Truck Plus (`MH-12-RN-5842`).
* **Dual-Book Rules:** Calculates depreciation under both **Companies Act 2013** (for P&L/Balance Sheet) and **Income Tax Act** (Block of Assets).
* **⚡ "Run Monthly Depreciation" Button:** One-click automated calculation that updates Net Book Values across all active assets and auto-posts a double-entry Journal Voucher to the General Ledger.

### 13.4 Tab 4: Factory Gate Passes (RGP & NRGP)
* **Returnable Gate Pass (RGP):**
  * Used for outside job-work: hydraulic cylinders sent for hard-chrome plating, motor rewinding, or customer demonstration.
  * **Aging Overdue Alerts:** If goods remain unreturned past 14 days, a red alert pill (`⚠️ Overdue for Return`) is triggered.
* **Non-Returnable Gate Pass (NRGP):**
  * Used for finished machinery delivery, scrap off-cut removal, or tool write-offs.
* **Printable Slips:** One-click formal printout with 3 signature blocks (Store Department, Security Checkpoint In-Charge, Carrier Driver).

### 13.5 Tab 5: Chart of Accounts (COA) & Master Ledgers
Granular classification of all business transactions:
* **Direct Manufacturing Expenses:** Factory Electricity (MSEDCL heavy industrial load), Consumables & Welding Spares, Inward Freight & Cartage, Direct Assembly Labour Wages.
* **Indirect Administrative Expenses:** Office Rent, Office Utilities & Broadband, Outward Distribution Freight, Software Licences/AMC, Administrative Salaries, Rates & Municipal Taxes.
* **Provisions & Payables:**
  * **MSME Vendors:** Tagged for mandatory **45-day payment compliance under Section 43B(h)**.
  * **TDS Payable under Section 194C:** Contractor fabrication work.
  * **TDS Payable under Section 194J:** Professional engineering & technical fees.
  * **Accrued Electricity & Salaries:** Monthly provisions.
* **Incomes:** Invoiced Machinery Sales Revenue, Factory Scrap Metal Sales, Bank FD Interest.

### 13.6 Tab 6: Bank Reconciliation Statement (BRS)
* Connected to **HDFC Bank Current Account (`502000348821`)**.
* Displays Bank Statement Balance vs. ERP General Ledger Book Balance.
* **Rule-Based UTR Matching:** Automatically matches statement deposits/withdrawals with ERP vouchers via RTGS, NEFT, IMPS, or Cheque reference numbers.
* **Unreconciled Clearing Panel:** 1-Click button allows accountants to clear direct bank debits (e.g. MSEDCL Auto-Debit NACH, bank charges) directly into the ledger while viewing the statement line.

### 13.7 Tab 7: Legacy ERP Continuity & Cut-Over Tool
* **Phase 1: Cut-over Opening Trial Balance:**
  * Imports closing balances from legacy ERP (Tally / Busy) as of the switchover date (e.g. 31st Oct 2026).
  * Automatically verifies: $\text{Total Migrated Debits} = \text{Total Migrated Credits}$.
* **Phase 2: Live Document Continuity (Pending Invoices & Active RGPs):**
  * Absorbs pending bill-by-bill customer invoices (`Sundry Debtors`) so when a client pays next week, the receipt matches their historical invoice ID.
  * Absorbs open historical Returnable Gate Passes so security guards can clear returns for items that left before the switchover.

---

## CHAPTER 14: MIS & Executive Discussion Reports Hub

> **Navigation:** Click **"MIS & Financial Reports"** in the sidebar.  
> **Purpose:** Executive bird's-eye visibility for directors, weekly management cadence reviews, and sales performance analytics.

### 14.1 Key Discussion Pipeline (Weekly Friday Cadence)
* Every Friday, management reviews:
  * Total Pipeline Opportunity Value (e.g. `₹7,05,85,500`).
  * Expected POs in 1-3 Weeks (High Probability Deals).
  * Confirmed Active Orders Under Manufacturing (e.g. `₹1,27,34,618`).
* Review table displays customer name, equipment scope, quoted value, expected PO closing timeline, and assigned sales engineer.

### 14.2 Funnel Analytics & Conversion Metrics
* Tracks lead-to-quotation and quotation-to-PO conversion rates.
* Analyzes reasons for lost deals (price, delivery timeline, customized dimensions) to continuously improve Aguatech's win rates.
* One-click **"Export Excel"** and **"Print Review"** for executive meetings.

---

## CHAPTER 15: Visual Automation Canvas

> **Navigation:** Click **"Visual Zapier Canvas"** in the sidebar.  
> **Purpose:** Drag-and-drop workflow visualizer that controls how triggers connect to automated actions.

### 15.1 Workflow Triggers & Actions
* **Trigger 1:** `New Email Ingested from IndiaMART` $\longrightarrow$ **Action:** Auto-parse specs, assign sales engineer via Round-Robin, send introductory WhatsApp within 60 seconds.
* **Trigger 2:** `Sales Order Confirmed` $\longrightarrow$ **Action:** Generate Project ID, notify Stores department to check Sub-BOM stock.
* **Trigger 3:** `125% Load Test PDI Passed` $\longrightarrow$ **Action:** Unlock GST Invoice generation, alert Dispatch logistics.
* **Trigger 4:** `RGP Return Overdue (> 14 Days)` $\longrightarrow$ **Action:** Send alert notification to Storekeeper and Accounts.

---

## CHAPTER 16: User Management, Role Authorization (RBAC) & System Settings

> **Navigation:** Click **"User Management"** in the sidebar.  
> **Purpose:** Maintain team credentials, mobile-number logins, permissions, and round-robin assignment queues.

### 16.1 The 7 Enterprise Roles & Permissions Matrix

| Enterprise Role | Modules Visible | Permissions & Operational Scope |
| :--- | :--- | :--- |
| **1. ADMIN (Managing Director & Systems Admin)** | All 16 Modules | Full unrestricted master access, user creation, deletion audit authority, system settings. |
| **2. MANAGER (Works & Commercial Manager)** | CRM, Sales, Production, Quality, Accounts, MIS | Full pipeline monitoring, discount approvals, team analytics, shift oversight. |
| **3. SALES PERSON (Sales Engineers)** | B2B CRM, Quotations, Calendar, WhatsApp Desk | Sees assigned leads only, generates proposals, tracks customer follow-ups. |
| **4. ACCOUNT PERSONAL (Senior Accountant)** | Sales Invoices, Procurement, FICO, Gate Passes, BRS | Books vendor bills, issues GST tax invoices, posts vouchers, reconciles bank. |
| **5. DESIGN PERSONAL (Engineering & CAD)** | Master Data Hub, Production BOM, Project CAD | Builds Sub-BOMs, uploads machine drawings, custom engineering parameters. |
| **6. PRODUCTION PERSONAL (Shop Floor Leads)** | Manufacturing & BOM, Store Issue IP, Output OP | Issues materials from Central Store, tracks job cards, logs machine serial numbers. |
| **7. SERVICE PERSONAL (Field Technicians)** | Warranty & AMC Desk, Service Tickets, Calendar | Resolves breakdown calls, records quarterly AMC visits, logs replaced spares. |

### 16.2 Creating a New User & Setting Credentials
1. Click **"+ Add Staff Member"**.
2. **Name:** Full employee name (e.g. `Pratiksha Chafe`).
3. **Login ID / Mobile Number:** Employee's 10-digit mobile number (e.g. `9890161797`).
4. **Official Email:** (e.g. `sales2@aguatech.in`).
5. **Role & Department:** Select from the 7 enterprise roles.
6. **Password:** Set user's initial secure password (e.g. `Aguatech@123`). User can change it upon first login.
7. **Round-Robin Toggle:** Check **"Include in Round-Robin Lead Distribution"** so new inquiries from IndiaMART are automatically routed to this engineer.
8. Click **"Save User"**.

### 16.3 System Configuration & Settings
* **Gmail IMAP Settings:** Enter Host (`imap.gmail.com`), Port (`993`), Username (`aguatechengineers@gmail.com`), and Google 16-character App Password.
* **IndiaMART REST API:** Enter registered mobile (`7030914657`) and CRM Key.
* **WhatsApp Cloud API:** Configure Meta Business Phone Number ID and Access Token for live customer messaging.
* **Testing Toggle:** Switch between **Simulation Mode** (for staff training without sending real customer messages) and **Live Production Mode**.

---

## CHAPTER 17: Step-by-Step Quick Reference Cheat Sheets for Daily Work

### Cheat Sheet 1: How to Create a Quotation in 3 Minutes
1. Go to **"Sales Orders & Invoicing"** $\to$ Tab **"Quotations"** $\to$ Click **"+ New Quotation"**.
2. Select **Customer Name** from dropdown.
3. Select **Machine Model** (e.g. `Electro-Hydraulic Goods Lift 0.5T`).
4. Type any custom modification requested by buyer in **"Custom Specifications"**.
5. Verify Price and Tax split (CGST/SGST 18%).
6. Click **"Save Proposal"** $\to$ Click **"Print"** to hand or email the PDF to the client.

### Cheat Sheet 2: How to Issue Materials to the Shop Floor (IP Voucher)
1. Go to **"Manufacturing & BOM"** $\to$ Tab **"Input to Production (IP Voucher)"**.
2. Select the **Project Number** (e.g. `PR/26-27/0102|00001`).
3. Click **"Pick-Up from Sub-BOM"** $\to$ Required channels, motor, valves and steel plates will auto-load.
4. Verify Issue Quantities against Central Store stock.
5. Click **"Confirm Issue"** $\to$ Stock automatically decrements in Central Store, WIP increases, and printable Store Issue Note is generated.

### Cheat Sheet 3: How to Receive a Finished Machine (OP Voucher)
1. Go to **"Manufacturing & BOM"** $\to$ Tab **"Output to Production (OP Voucher)"**.
2. Select the **Project Number**.
3. Enter Machine Serial Number (e.g. `AG-EGL-2026-0045`).
4. Select destination bay (`Wagholi Finished Goods Yard`).
5. Click **"Confirm Output Receipt"** $\to$ Machine is now officially in stock and ready for 125% Load Testing.

### Cheat Sheet 4: How to Clear a Machine for Dispatch (PDI Certificate)
1. Go to **"Quality & PDI (QM)"** $\to$ Click **"New PDI Certificate"**.
2. Select the Machine Serial Number.
3. Input 125% proof load test result (e.g. 625 kg on 500 kg unit, 175 bar pressure).
4. Verify all limit switches and paint thickness.
5. Click **"Authorize PDI Certificate"** $\to$ Machine is legally cleared for commercial transport.

### Cheat Sheet 5: How to Generate GST Tax Invoice & Gate Pass
1. Go to **"Sales Orders & Invoicing"** $\to$ Tab **"GST Invoices & Challans"**.
2. Click **"+ New GST Invoice"** $\to$ Select the Confirmed Sales Order.
3. Verify Transporter Name, Vehicle Number, and E-Way Bill Number.
4. Click **"Generate Invoice"** $\to$ Click **"Print"** for official 3-copy invoice.
5. Go to **"Finance & Accounts"** $\to$ Tab **"Gate Passes"** $\to$ Click **"Issue Gate Pass"** (NRGP) for the delivery vehicle to leave Wagholi main factory gate.

### Cheat Sheet 6: How to Run Monthly Capital Asset Depreciation
1. Go to **"Finance & Accounts"** $\to$ Tab **"Fixed Assets & Depr"**.
2. Click **"⚡ Run Monthly Depreciation"**.
3. Click **"OK"** to confirm.
4. The system calculates WDV wear on all computers, CNC machines, vehicles, and furniture, updates Net Book Values, and automatically posts a double-entry Journal Voucher to the General Ledger.

---

*Operational Manual maintained by Aguatech FlowERP Systems Administration.*  
*Plant Address: Gat No. 124, Wagholi Industrial Area, Pune - 412207, Maharashtra.*

