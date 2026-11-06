import sqlite3
import datetime
from dateutil import parser

db_path = 'server/prisma/dev.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

cursor.execute("SELECT id, createdAt, inquiryDate, updatedAt FROM Lead")
rows = cursor.fetchall()

updated_count = 0

for row in rows:
    lead_id, created_at, inquiry_date, updated_at = row
    
    # Process createdAt
    new_created_at = created_at
    if isinstance(created_at, str):
        try:
            dt = parser.parse(created_at)
            # Store as epoch ms
            new_created_at = int(dt.timestamp() * 1000)
        except Exception as e:
            print(f"Error parsing created_at {created_at}: {e}")
            
    # Process inquiryDate
    new_inquiry_date = inquiry_date
    if inquiry_date is not None:
        if isinstance(inquiry_date, str):
            try:
                dt = parser.parse(inquiry_date)
                new_inquiry_date = int(dt.timestamp() * 1000)
            except Exception as e:
                print(f"Error parsing inquiry_date {inquiry_date}: {e}")
    else:
        # If inquiryDate was null, default it to createdAt
        new_inquiry_date = new_created_at

    # Process updatedAt
    new_updated_at = updated_at
    if isinstance(updated_at, str):
        try:
            dt = parser.parse(updated_at)
            new_updated_at = int(dt.timestamp() * 1000)
        except Exception:
            new_updated_at = new_created_at
            
    cursor.execute("""
        UPDATE Lead SET
            createdAt = ?,
            inquiryDate = ?,
            updatedAt = ?
        WHERE id = ?
    """, (new_created_at, new_inquiry_date, new_updated_at, lead_id))
    updated_count += 1

conn.commit()
conn.close()

print(f"Successfully normalized timestamps for {updated_count} leads to integer epoch milliseconds.")
