import sqlite3

conn = sqlite3.connect('server/prisma/dev.db')
c = conn.cursor()

# 1. Update IndiaMART BuyLeads
c.execute("""
    UPDATE Lead 
    SET leadType = 'BUY_LEAD' 
    WHERE rawEmailBody LIKE '%Buy Lead through IndiaMART%' 
       OR rawEmailBody LIKE '%buyleads@indiamart.com%'
       OR rawEmailBody LIKE '%Buylead Details:%'
""")

# 2. Update Direct Inquiries
c.execute("""
    UPDATE Lead 
    SET leadType = 'DIRECT' 
    WHERE leadType IS NULL 
       OR rawEmailBody LIKE '%buyershelpdesk@indiamart.com%'
       OR rawEmailBody LIKE '%Enquiry for%'
       OR source = 'WHATSAPP'
""")

conn.commit()

c.execute("SELECT leadType, COUNT(*) FROM Lead GROUP BY leadType")
print("Breakdown:", c.fetchall())

c.execute("SELECT source, leadType, COUNT(*) FROM Lead GROUP BY source, leadType")
print("Source & LeadType breakdown:", c.fetchall())

conn.close()
