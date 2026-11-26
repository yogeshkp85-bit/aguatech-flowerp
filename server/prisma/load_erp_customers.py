import openpyxl
import re
import sqlite3
import os
import uuid

# GST State Mapping
GST_STATE_MAP = {
    '01': ('Jammu and Kashmir', 'JK'), '02': ('Himachal Pradesh', 'HP'), '03': ('Punjab', 'PB'),
    '04': ('Chandigarh', 'CH'), '05': ('Uttarakhand', 'UK'), '06': ('Haryana', 'HR'),
    '07': ('Delhi', 'DL'), '08': ('Rajasthan', 'RJ'), '09': ('Uttar Pradesh', 'UP'),
    '10': ('Bihar', 'BR'), '11': ('Sikkim', 'SK'), '12': ('Arunachal Pradesh', 'AR'),
    '13': ('Nagaland', 'NL'), '14': ('Manipur', 'MN'), '15': ('Mizoram', 'MZ'),
    '16': ('Tripura', 'TR'), '17': ('Meghalaya', 'ML'), '18': ('Assam', 'AS'),
    '19': ('West Bengal', 'WB'), '20': ('Jharkhand', 'JH'), '21': ('Odisha', 'OD'),
    '22': ('Chhattisgarh', 'CG'), '23': ('Madhya Pradesh', 'MP'), '24': ('Gujarat', 'GJ'),
    '26': ('Dadra & Nagar Haveli and Daman & Diu', 'DD'), '27': ('Maharashtra', 'MH'),
    '29': ('Karnataka', 'KA'), '30': ('Goa', 'GA'), '31': ('Lakshadweep', 'LD'),
    '32': ('Kerala', 'KL'), '33': ('Tamil Nadu', 'TN'), '34': ('Puducherry', 'PY'),
    '35': ('Andaman & Nicobar Islands', 'AN'), '36': ('Telangana', 'TS'), '37': ('Andhra Pradesh', 'AP'),
    '38': ('Ladakh', 'LA')
}

EXCEL_PATH = r'C:\Users\Admin\.gemini\antigravity\brain\4f6dd5e4-b490-4f1f-8f79-6f97a741a90d\.user_uploaded\media_1795680013849_04e68d62.xlsx'
DB_PATH = r'server\prisma\dev.db'

def normalize_text(text):
    if not text: return ''
    t = re.sub(r'^\s*M/s\.?\s*', '', str(text), flags=re.I)
    t = re.sub(r'[^a-zA-Z0-9]', '', t).lower()
    return t

def extract_pan(gstin):
    if gstin and len(gstin.strip()) == 15 and re.match(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$', gstin.strip(), re.I):
        return gstin.strip()[2:12].upper()
    return None

def parse_address_components(address, gstin=None):
    if not address:
        return 'Pune', 'Maharashtra', 'MH', None
    
    clean_addr = address.strip()
    
    # Extract pincode
    pin_match = re.search(r'\b([1-9][0-9]{5})\b', clean_addr)
    pincode = pin_match.group(1) if pin_match else None
    
    state = 'Maharashtra'
    state_code = 'MH'
    
    if gstin and len(gstin) >= 2 and gstin[:2] in GST_STATE_MAP:
        state, state_code = GST_STATE_MAP[gstin[:2]]
    else:
        for code, (st_name, st_code) in GST_STATE_MAP.items():
            if re.search(r'\b' + re.escape(st_name) + r'\b', clean_addr, re.I):
                state = st_name
                state_code = st_code
                break
    
    # Extract city
    parts = [p.strip() for p in re.split(r'[,]+', clean_addr) if p.strip()]
    city = 'Pune'
    
    known_cities = [
        'Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur',
        'Thane', 'Chakan', 'Bhosari', 'Pimpri', 'Chinchwad', 'Baramati', 'Satara',
        'Belgaum', 'Belagavi', 'Bengaluru', 'Bangalore', 'Dharwad', 'Hosur',
        'Vadodara', 'Ahmedabad', 'Surat', 'Rajkot', 'Halol', 'Sanand', 'Bhilad',
        'Hyderabad', 'Secunderabad', 'Chennai', 'Lucknow', 'Kanpur', 'Noida',
        'Gurgaon', 'Gurugram', 'Faridabad', 'Jamshedpur', 'Ranchi', 'Bhubaneswar',
        'Balasore', 'Bhopal', 'Indore', 'Ludhiana', 'Mohali', 'Chandigarh', 'Goa'
    ]
    for c in known_cities:
        if re.search(r'\b' + re.escape(c) + r'\b', clean_addr, re.I):
            city = c
            break
    else:
        if len(parts) >= 3:
            city = parts[-3]
        elif len(parts) >= 2:
            city = parts[-2]
            
    return city, state, state_code, pincode

def derive_plant_name(address, idx):
    if not address:
        return f'Plant Site {idx}'
    
    # Check for known midc or plant indicators
    m = re.search(r'([A-Za-z0-9\s-]+(?:MIDC|GIDC|SEZ|Works|Plant|Complex|Estate|Unit[ -]?[0-9A-Za-z]*|Branch|Factory))', address, re.I)
    if m:
        candidate = m.group(1).strip()
        if len(candidate) > 4 and len(candidate) < 40:
            return candidate
            
    parts = [p.strip() for p in re.split(r'[,]+', address) if p.strip()]
    if parts:
        first = parts[0]
        if len(first) > 3 and len(first) < 40:
            return first
    return f'Plant Site {idx}'

def main():
    wb = openpyxl.load_workbook(EXCEL_PATH)
    sheet = wb.active
    
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    
    cur.execute('SELECT id, customerCode, companyName, gstin, pan, billingAddress, city, state FROM CustomerMaster')
    existing_custs = cur.fetchall()
    
    existing_by_gstin = {}
    existing_by_pan = {}
    existing_by_norm = {}
    
    for row in existing_custs:
        cid, code, cname, gstin, pan, addr, city, state = row
        if gstin and gstin.strip().upper() not in ['NULL', 'UNREGISTERED']:
            existing_by_gstin[gstin.strip().upper()] = row
        if pan:
            existing_by_pan[pan.strip().upper()] = row
        elif gstin and len(gstin.strip()) == 15:
            p = extract_pan(gstin)
            if p: existing_by_pan[p] = row
        norm = normalize_text(cname)
        if norm:
            existing_by_norm[norm] = row

    # Group sheet rows
    cust_groups = {}
    for i in range(2, sheet.max_row + 1):
        raw_name = str(sheet.cell(i, 2).value or '').strip()
        if not raw_name: continue
        raw_gstin = str(sheet.cell(i, 4).value or '').strip()
        gstin = raw_gstin.upper() if raw_gstin and raw_gstin.upper() not in ['NULL', 'UNREGISTERED'] else None
        buyer_addr = str(sheet.cell(i, 3).value or '').strip()
        ship_addr = str(sheet.cell(i, 6).value or '').strip()
        ship_gstin = str(sheet.cell(i, 7).value or '').strip()
        if ship_addr.upper() == 'NULL': ship_addr = ''
        if ship_gstin.upper() in ['NULL', 'UNREGISTERED']: ship_gstin = None

        key = gstin if gstin else normalize_text(raw_name)
        if key not in cust_groups:
            clean_name = re.sub(r'^\s*M/s\.?\s*', '', raw_name, flags=re.I).strip()
            cust_groups[key] = {
                'raw_name': raw_name,
                'clean_name': clean_name,
                'gstin': gstin,
                'pan': extract_pan(gstin),
                'buyer_addr': buyer_addr,
                'ship_sites': []
            }
        if ship_addr:
            cust_groups[key]['ship_sites'].append({
                'address': ship_addr,
                'gstin': ship_gstin or gstin
            })

    print(f'Total ERP rows: {sheet.max_row - 1}')
    print(f'Distinct Customer entities to process: {len(cust_groups)}')
    
    # Find max existing customerCode number (e.g. CUST-001 -> 1)
    cur.execute('SELECT customerCode FROM CustomerMaster')
    existing_codes = [r[0] for r in cur.fetchall()]
    max_num = 0
    for c in existing_codes:
        m = re.match(r'CUST-?0*([0-9]+)$', c, re.I)
        if m:
            max_num = max(max_num, int(m.group(1)))
    
    print(f'Highest existing sequential CUST number: {max_num}')
    
    next_cust_num = max_num + 1
    updated_count = 0
    created_count = 0
    shipping_created_count = 0
    
    for key, grp in cust_groups.items():
        matched_row = None
        match_type = ''
        
        # 1. Match by GSTIN
        if grp['gstin'] and grp['gstin'] in existing_by_gstin:
            matched_row = existing_by_gstin[grp['gstin']]
            match_type = 'GSTIN'
        # 2. Match by PAN
        elif grp['pan'] and grp['pan'] in existing_by_pan:
            matched_row = existing_by_pan[grp['pan']]
            match_type = 'PAN'
        # 3. Match by Normalized Company Name
        else:
            norm = normalize_text(grp['clean_name'])
            if norm in existing_by_norm:
                matched_row = existing_by_norm[norm]
                match_type = 'NAME_EXACT'
            else:
                for ex_norm, ex_row in existing_by_norm.items():
                    if len(norm) >= 6 and (norm.startswith(ex_norm) or ex_norm.startswith(norm)):
                        matched_row = ex_row
                        match_type = 'NAME_PREFIX'
                        break
        
        city, state, state_code, pincode = parse_address_components(grp['buyer_addr'], grp['gstin'])
        
        cust_id = None
        
        if matched_row:
            cust_id = matched_row[0]
            # Update customer details
            # If current DB has no GSTIN or generic address, update it!
            cur.execute('''
                UPDATE CustomerMaster
                SET companyName = ?,
                    gstin = COALESCE(?, gstin),
                    pan = COALESCE(?, pan),
                    billingAddress = CASE WHEN (billingAddress IS NULL OR billingAddress = '' OR billingAddress = 'Pune' OR LENGTH(billingAddress) < 15) THEN ? ELSE billingAddress END,
                    city = CASE WHEN (city IS NULL OR city = '') THEN ? ELSE city END,
                    state = CASE WHEN (state IS NULL OR state = '') THEN ? ELSE state END,
                    stateCode = CASE WHEN (stateCode IS NULL OR stateCode = '') THEN ? ELSE stateCode END,
                    pincode = COALESCE(?, pincode),
                    updatedAt = CURRENT_TIMESTAMP
                WHERE id = ?
            ''', (
                grp['clean_name'],
                grp['gstin'],
                grp['pan'],
                grp['buyer_addr'] if grp['buyer_addr'] else 'Pune, Maharashtra',
                city,
                state,
                state_code,
                pincode,
                cust_id
            ))
            updated_count += 1
        else:
            cust_id = str(uuid.uuid4())
            cust_code = f'CUST-{next_cust_num:03d}'
            next_cust_num += 1
            
            cur.execute('''
                INSERT INTO CustomerMaster (
                    id, customerCode, companyName, contactPerson, email, phone,
                    gstin, pan, billingAddress, city, state, pincode, stateCode,
                    paymentTerms, creditLimitDays, createdAt, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ''', (
                cust_id,
                cust_code,
                grp['clean_name'],
                'Commercial / Purchase In-Charge',
                '',
                '9822000000',
                grp['gstin'],
                grp['pan'],
                grp['buyer_addr'] if grp['buyer_addr'] else f'{city}, {state}',
                city,
                state,
                pincode,
                state_code,
                '50% Advance with PO, 50% Before Dispatch Against PDI',
                30
            ))
            created_count += 1
            
            # Record in existing lookup so any subsequent rows match this newly created customer
            norm = normalize_text(grp['clean_name'])
            existing_by_norm[norm] = (cust_id, cust_code, grp['clean_name'], grp['gstin'], grp['pan'], grp['buyer_addr'], city, state)
            if grp['gstin']: existing_by_gstin[grp['gstin']] = existing_by_norm[norm]
            if grp['pan']: existing_by_pan[grp['pan']] = existing_by_norm[norm]
            
        # Now handle Shipping Addresses for this customer
        # Fetch existing shipping addresses for this customer to prevent duplication
        cur.execute('SELECT id, address, isDefault FROM CustomerShippingAddress WHERE customerId = ?', (cust_id,))
        existing_ships = cur.fetchall()
        existing_ship_addrs = set(normalize_text(s[1]) for s in existing_ships)
        has_default_ship = any(s[2] for s in existing_ships)
        
        # If no shipping sites provided in sheet, create one from Buyer Address if no shipping addresses exist yet
        sites_to_add = grp['ship_sites']
        if not sites_to_add and grp['buyer_addr'] and len(existing_ships) == 0:
            sites_to_add = [{'address': grp['buyer_addr'], 'gstin': grp['gstin']}]
            
        for s_idx, site in enumerate(sites_to_add):
            s_addr = site['address']
            if not s_addr: continue
            norm_s_addr = normalize_text(s_addr)
            if norm_s_addr in existing_ship_addrs:
                continue # Duplicate shipping address already exists
                
            s_city, s_state, s_state_code, s_pin = parse_address_components(s_addr, site['gstin'])
            plant_name = derive_plant_name(s_addr, s_idx + 1)
            is_def = 1 if (not has_default_ship and s_idx == 0) else 0
            if is_def: has_default_ship = True
            
            ship_id = str(uuid.uuid4())
            cur.execute('''
                INSERT INTO CustomerShippingAddress (
                    id, customerId, plantName, address, city, state, pincode, stateCode,
                    branchGstin, siteContactName, sitePhone, isDefault, createdAt, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ''', (
                ship_id,
                cust_id,
                plant_name,
                s_addr,
                s_city,
                s_state,
                s_pin,
                s_state_code,
                site['gstin'],
                'Site In-Charge',
                '9822000000',
                is_def
            ))
            existing_ship_addrs.add(norm_s_addr)
            shipping_created_count += 1

    conn.commit()
    conn.close()
    
    print('\n================ IMPORT SUMMARY ================')
    print(f'Total Existing Customers Updated / Enriched: {updated_count}')
    print(f'Total New Customers Created: {created_count}')
    print(f'Total Shipping Plants / Sites Created: {shipping_created_count}')
    print('================================================\n')

if __name__ == '__main__':
    main()

