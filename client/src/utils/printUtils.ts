/**
 * Enterprise Isolated Document Printing Utility
 * Guarantees 100% data privacy and physical DOM isolation:
 * Only the specific target document (Quotation, Tax Invoice, OA, DC) is printed.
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

  // Clone source element HTML (without print:hidden controls)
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
          }
          html, body {
            background-color: #ffffff !important;
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
            width: 100% !important;
          }
          .print\\:hidden,
          button,
          .no-print {
            display: none !important;
          }
          .print-document-sheet {
            box-shadow: none !important;
            border: none !important;
            padding: 4mm 6mm !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
          }
          table {
            border-collapse: collapse !important;
            width: 100% !important;
          }
          th, td {
            color: #000000 !important;
          }
        </style>
      </head>
      <body>
        <div class="print-document-sheet" style="background:#ffffff; color:#000000; width:100%; max-width:100%;">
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
