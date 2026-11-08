/**
 * Utility to render authentic quoted email threads (RFC 2822 / MIME format)
 * Displays original marketplace/email inquiry details below outreach emails
 */
export function renderQuotedOriginalThread(options: {
  source: string;
  inquiryDate?: Date | string;
  originalSubject?: string;
  productName: string;
  buyerName: string;
  buyerDetailsJson?: string;
  rawEmailBody?: string;
  senderEmail?: string;
}): string {
  const { source, inquiryDate, originalSubject, productName, buyerName, buyerDetailsJson, rawEmailBody } = options;
  const senderEmail = options.senderEmail || process.env.SMTP_USER || process.env.GMAIL_USER || 'aguatechengineers@gmail.com';

  const dateStr = inquiryDate && !isNaN(new Date(inquiryDate).getTime())
    ? new Date(inquiryDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST'
    : 'Recent Marketplace Notification';

  const sourceLabel = source === 'INDIAMART' ? 'IndiaMART Buyer Notification <buyershelpdesk@indiamart.com>'
    : source === 'TRADEINDIA' ? 'TradeIndia Inquiry Alert <inquiry@tradeindia.com>'
    : `${source || 'Inbound'} Inquiry Notification`;

  const subj = originalSubject || `Enquiry for ${productName}`;

  // Parse structured details if present
  let detailsTable = '';
  if (buyerDetailsJson) {
    try {
      const details = typeof buyerDetailsJson === 'string' ? JSON.parse(buyerDetailsJson) : buyerDetailsJson;
      const rows = Object.entries(details)
        .filter(([k, v]) => v && typeof v === 'string' && v.trim() && !k.toLowerCase().includes('password') && !k.toLowerCase().includes('token'))
        .map(([k, v]) => `<tr><td style="padding: 4px 10px; color: #64748b; font-weight: 600; width: 140px; border-bottom: 1px solid #e2e8f0;">${k}:</td><td style="padding: 4px 10px; color: #1e293b; border-bottom: 1px solid #e2e8f0;">${v}</td></tr>`)
        .join('');

      if (rows) {
        detailsTable = `<table style="width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13px;">${rows}</table>`;
      }
    } catch (e) {
      // Fallback silently if JSON malformed
    }
  }

  // Sanitize raw body preview (strip huge base64 images or scripts, limit to clean 1500 chars)
  let bodyPreview = '';
  if (rawEmailBody) {
    const cleanBody = rawEmailBody
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleanBody.length > 20) {
      bodyPreview = `
        <div style="margin-top: 10px; padding: 10px 14px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; font-family: monospace, sans-serif; font-size: 12px; color: #475569; white-space: pre-wrap; max-height: 250px; overflow-y: auto;">
          ${cleanBody.slice(0, 1500)}${cleanBody.length > 1500 ? '...\n[Message clipped for length]' : ''}
        </div>
      `;
    }
  }

  return `
    <div style="margin-top: 36px; padding-top: 20px; border-top: 2px dashed #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <p style="color: #64748b; font-size: 12px; margin: 0 0 10px 0; line-height: 1.5;">
        <strong>───────── Original Inquiry Notification ─────────</strong><br>
        <strong>From:</strong> ${sourceLabel}<br>
        <strong>Date:</strong> ${dateStr}<br>
        <strong>Subject:</strong> ${subj}<br>
        <strong>To:</strong> ${senderEmail}
      </p>
      <div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 14px 18px; border-radius: 4px; font-size: 13px; color: #334155; line-height: 1.6;">
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #0369a1;">
          Original Lead Record (${source}): ${productName} — ${buyerName || 'Client Inquiry'}
        </p>
        ${detailsTable}
        ${bodyPreview}
      </div>
    </div>
  `;
}

