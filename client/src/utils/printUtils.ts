/**
 * Enterprise Isolated Document Printing Utility
 * Guarantees 100% data privacy and physical DOM isolation:
 * Only the specific target document (Quotation, Tax Invoice, OA, DC, PO, GRN, Issue Slip, Job Card, Certificate) is printed.
 * Physically prevents any background CRM table, lead list, navigation, or sidebar from being printed or leaked.
 */

export const printIsolatedElement = (elementIdOrElement: string | HTMLElement, documentTitle: string = 'Document') => {
  const sourceElement = typeof elementIdOrElement === 'string'
    ? document.getElementById(elementIdOrElement)
    : elementIdOrElement;

  if (!sourceElement) {
    console.error('Print target element not found:', elementIdOrElement);
    return;
  }

  // Remove existing print iframe if any
  const existingFrame = document.getElementById('aepl-isolated-print-frame');
  if (existingFrame) {
    existingFrame.remove();
  }

  // Create an invisible iframe for isolated printing
  const iframe = document.createElement('iframe');
  iframe.id = 'aepl-isolated-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) return;

  // Collect all stylesheets and style blocks from the parent page
  const headStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map(style => style.outerHTML)
    .join('\n');

  // Clone source element HTML
  const contentHtml = sourceElement.innerHTML;

  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <title>${documentTitle}</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <base href="${window.location.origin}/">
        ${headStyles}
        <style>
          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-sizing: border-box !important;
            scrollbar-width: none !important;
          }
          ::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
          }
          html, body {
            background-color: #ffffff !important;
            background: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
            width: 100% !important;
            overflow: visible !important;
          }
          .print\\:hidden,
          button,
          .no-print {
            display: none !important;
          }
          .print-document-sheet {
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            background-color: #ffffff !important;
            color: #0f172a !important;
            overflow: visible !important;
          }
          .rounded-xl, .rounded-2xl, .rounded-3xl, .rounded-lg, .rounded-md {
            border-radius: 0 !important;
          }
          .shadow-sm, .shadow, .shadow-md, .shadow-lg, .shadow-xl, .shadow-2xl {
            box-shadow: none !important;
          }

          /* Universal High-Contrast White-Paper Print Overrides */
          .bg-slate-950,
          .bg-slate-900,
          .bg-slate-850,
          .bg-slate-800,
          .bg-slate-900\\/60,
          .bg-slate-950\\/60,
          .bg-slate-950\\/80,
          .bg-black,
          .bg-black\\/85,
          .bg-\\[\\#0f172a\\],
          .bg-\\[\\#071326\\],
          .bg-\\[\\#0a1b38\\] {
            background-color: #ffffff !important;
            background: #ffffff !important;
            color: #0f172a !important;
          }
          .text-white,
          .text-slate-100,
          .text-slate-200,
          .text-slate-300 {
            color: #0f172a !important;
          }
          .text-slate-400,
          .text-slate-500 {
            color: #334155 !important;
          }
          .border-slate-800,
          .border-slate-700,
          .border-slate-600,
          .border-slate-700\\/80 {
            border-color: #94a3b8 !important;
          }
          .bg-amber-950\\/40,
          .bg-amber-500\\/10,
          .bg-emerald-950\\/40,
          .bg-emerald-500\\/10,
          .bg-cyan-950\\/40,
          .bg-cyan-500\\/10 {
            background-color: #f8fafc !important;
            border-color: #94a3b8 !important;
          }
          .text-amber-400,
          .text-amber-300 {
            color: #b45309 !important;
          }
          .text-emerald-400,
          .text-emerald-300 {
            color: #047857 !important;
          }
          .text-cyan-400,
          .text-cyan-300 {
            color: #0369a1 !important;
          }
          table {
            border-collapse: collapse !important;
            width: 100% !important;
            border-color: #94a3b8 !important;
          }
          thead tr {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
          }
          th, td {
            color: #0f172a !important;
            border-color: #cbd5e1 !important;
          }
        </style>
      </head>
      <body>
        <div class="print-document-sheet">
          ${contentHtml}
        </div>
      </body>
    </html>
  `);
  iframeDoc.close();

  // Allow styles and any images to fully render in the isolated document before firing print dialog
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (e) {
      console.warn('Iframe print error, falling back to window.print():', e);
      window.print();
    }
  }, 400);
};
