const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function htmlToText(html) {
  if (!html) return '';
  let text = html;
  text = text.replace(/<(br|p|div|tr|h[1-6]|li)\b[^>]*>/gi, '\n');
  text = text.replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '\n');
  text = text.replace(/<td\b[^>]*>/gi, ' ');
  text = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/&nbsp;/gi, ' ');
  text = text.replace(/&#43;/gi, '+');
  text = text.replace(/&amp;/gi, '&');
  text = text.replace(/&lt;/gi, '<');
  text = text.replace(/&gt;/gi, '>');
  text = text.replace(/&quot;/gi, '"');
  text = text.replace(/&#39;/gi, "'");
  text = text.replace(/&#[0-9]+;/gi, ' ');
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return text
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

(async () => {
  const l = await prisma.lead.findFirst({ where: { phone: { contains: '7600084866' } } });
  if (l) {
    const text = htmlToText(l.rawEmailBody);
    console.log('=== CLEANED TEXT ===');
    console.log(text.slice(0, 1500));
  }
})().finally(() => process.exit(0));
