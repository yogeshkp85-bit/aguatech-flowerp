import os
import sqlite3
import pandas as pd
import uuid
import datetime

excel_path = os.path.join(os.path.dirname(__file__), '..', 'Trade India Inquiries_2026-10-01_to_2026-10-31.xlsx')
db_path = os.path.join(os.path.dirname(__file__), 'prisma', 'dev.db')

print(f"Reading Excel file: {excel_path}")
df = pd.read_excel(excel_path)
print(f"Total rows in Excel: {len(df)}")

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get existing phones (last 10 digits) to prevent duplicates
cursor.execute("SELECT id, phone FROM Lead WHERE phone IS NOT NULL")
existing_leads = cursor.fetchall()
existing_phones = {}
for lid, p in existing_leads:
    digits = ''.join(c for c in p if c.isdigit())[-10:]
    if len(digits) == 10:
        existing_phones[digits] = lid

print(f"Found {len(existing_phones)} existing unique phone numbers in database.")

inserted = 0
updated = 0
skipped = 0

for idx, row in df.iterrows():
    raw_contact = str(row.get('Contact No', '')).strip()
    digits = ''.join(c for c in raw_contact if c.isdigit())
    if len(digits) < 10:
        skipped += 1
        continue
    
    last10 = digits[-10:]
    formatted_phone = f"+91-{last10}"

    raw_req = str(row.get('Requirement', '')).strip()
    # Clean "Looking for suppliers of ..."
    product_name = raw_req
    if product_name.lower().startswith('looking for suppliers of'):
        product_name = product_name[len('looking for suppliers of'):].strip()
    if not product_name or product_name == 'nan':
        product_name = 'Industrial Machinery'

    buyer_name = str(row.get('Sender', '')).strip()
    if not buyer_name or buyer_name == 'nan':
        buyer_name = f"TradeIndia Buyer ({product_name})"

    company = str(row.get('Company Name', '')).strip()
    if company == 'nan' or company.lower().startswith('new company-none'):
        company = None

    city = str(row.get('City', '')).strip()
    if city == 'nan':
        city = None

    state = str(row.get('State', '')).strip()
    if state == 'nan':
        state = None

    email = str(row.get('EmailID', '')).strip()
    if email == 'nan' or not email or '@' not in email:
        email = None

    # Parse date/time as epoch milliseconds
    raw_dt = row.get('Date/Time')
    if pd.notnull(raw_dt):
        dt_ms = int(pd.to_datetime(raw_dt).timestamp() * 1000)
        dt_str = pd.to_datetime(raw_dt).strftime('%Y-%m-%d %H:%M:%S')
    else:
        dt_ms = int(datetime.datetime.now().timestamp() * 1000)
        dt_str = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    lead_type = 'DIRECT' # All inquiries in this report are direct marketplace inquiries from buyers

    if last10 in existing_phones:
        # Update existing lead with accurate inquiry date, leadType and location if missing
        lead_id = existing_phones[last10]
        cursor.execute("""
            UPDATE Lead SET
                leadType = ?,
                inquiryDate = COALESCE(inquiryDate, ?),
                city = COALESCE(city, ?),
                state = COALESCE(state, ?),
                companyName = COALESCE(companyName, ?)
            WHERE id = ?
        """, (lead_type, dt_ms, city, state, company, lead_id))
        updated += 1
    else:
        new_id = str(uuid.uuid4())
        cursor.execute("""
            INSERT INTO Lead (
                id, source, leadType, inquiryDate, buyerName, companyName,
                email, phone, city, state, country, productName,
                quantity, probableValue, requirementType, buyerDetailsJson,
                rawEmailBody, isMaskedEmail, autoReplyEmailSent, autoReplyWhatsAppSent,
                pipelineStage, assignedTo, notes, createdAt, updatedAt
            ) VALUES (
                ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?,
                ?, ?, ?, ?,
                ?, ?, ?, ?, ?
            )
        """, (
            new_id, 'TRADEINDIA', lead_type, dt_ms, buyer_name, company,
            email, formatted_phone, city, state, 'IN', product_name,
            '1 Unit', None, 'Business Purchase', '{"sourceReport": "Trade India Inquiries October 2026"}',
            f"Imported from TradeIndia Portal Inquiries Report (Date: {dt_str})", False, False, False,
            'NEW', 'Sales Engineering Team', f"Direct TradeIndia Inquiry received on {dt_str}", dt_ms, dt_ms
        ))
        existing_phones[last10] = new_id
        inserted += 1

conn.commit()

cursor.execute("SELECT COUNT(*) FROM Lead")
total_now = cursor.fetchone()[0]

cursor.execute("SELECT leadType, COUNT(*) FROM Lead GROUP BY leadType")
breakdown = cursor.fetchall()

print(f"\n✅ Ingestion complete!")
print(f"Newly inserted leads: {inserted}")
print(f"Updated existing leads: {updated}")
print(f"Skipped (invalid phone): {skipped}")
print(f"Total leads in CRM now: {total_now}")
print(f"Breakdown by Lead Type: {breakdown}")

conn.close()
