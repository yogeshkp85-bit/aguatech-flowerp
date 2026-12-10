/**
 * Enterprise Isolated Document Printing Utility
 * Guarantees 100% data privacy and physical DOM isolation:
 * Only the specific target document (Quotation, Tax Invoice, OA, DC, PO, GRN, Issue Slip, Job Card, Certificate) is printed.
 * Inlines all compiled Tailwind/document CSS rules synchronously so production builds (Cloudflare Pages / Railway)
 * always render grids, flexboxes, borders, badges, and tables identically to the on-screen document preview.
 */

const collectDocumentStyles = (): { inlineCss: string; fallbackLinks: string } => {
  const inlineChunks: string[] = [];
  const fallbackLinks: string[] = [];

  Array.from(document.styleSheets).forEach((sheet) => {
    try {
      const rules = sheet.cssRules || sheet.rules;
      if (rules && rules.length > 0) {
        inlineChunks.push(Array.from(rules).map((rule) => rule.cssText).join('\n'));
        return;
      }
    } catch (_crossOriginErr) {
      // Cross-origin stylesheet cannot expose cssRules; keep <link> tag fallback
    }
    if (sheet.href) {
      fallbackLinks.push(`<link rel="stylesheet" href="${sheet.href}">`);
    }
  });

  // Also grab any inline <style> blocks not already present in document.styleSheets
  Array.from(document.querySelectorAll('style')).forEach((styleEl) => {
    const text = styleEl.textContent || '';
    if (text.trim() && !inlineChunks.some((chunk) => chunk.includes(text.trim().slice(0, 80)))) {
      inlineChunks.push(text);
    }
  });

  return {
    inlineCss: inlineChunks.join('\n'),
    fallbackLinks: fallbackLinks.join('\n')
  };
};

export const printIsolatedElement = (
  elementIdOrElement: string | HTMLElement,
  documentTitle: string = 'Document',
  options?: { landscape?: boolean }
) => {
  const isLandscape = Boolean(options?.landscape);
  const sourceElement = typeof elementIdOrElement === 'string'
    ? document.getElementById(elementIdOrElement)
    : elementIdOrElement;

  if (!sourceElement) {
    console.error('Print target element not found:', elementIdOrElement);
    return;
  }

  // Detect whether the printable sheet is already styled for crisp light/white paper
  const isAlreadyLightDocument =
    sourceElement.classList.contains('bg-white') ||
    Boolean(sourceElement.closest('.bg-white'));

  // Remove existing print iframe if any
  const existingFrame = document.getElementById('aepl-isolated-print-frame');
  if (existingFrame) {
    existingFrame.remove();
  }

  // Create an off-screen iframe with real A4 dimensions so flex/grid/responsive styles compute cleanly
  const iframe = document.createElement('iframe');
  iframe.id = 'aepl-isolated-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.left = '-99999px';
  iframe.style.top = '0';
  iframe.style.width = isLandscape ? '297mm' : '210mm';
  iframe.style.height = isLandscape ? '210mm' : '297mm';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) return;

  const { inlineCss, fallbackLinks } = collectDocumentStyles();
  const contentHtml = sourceElement.innerHTML;
  const wrapperModeClass = isAlreadyLightDocument ? 'print-light-paper' : 'print-dark-converted';

  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <title>${documentTitle}</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <base href="${window.location.origin}/">
        ${fallbackLinks}
        <style id="aepl-inlined-document-styles">
${inlineCss}
        </style>
        <style id="aepl-print-layout-overrides">
          @page {
            size: ${isLandscape ? 'A4 landscape' : 'A4 portrait'};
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
          html {
            font-size: 13px !important;
            background-color: #ffffff !important;
            background: #ffffff !important;
          }
          body {
            background-color: #ffffff !important;
            background: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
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
          .shadow-sm, .shadow, .shadow-md, .shadow-lg, .shadow-xl, .shadow-2xl {
            box-shadow: none !important;
          }

          /* Clean A4 Pagination Controls */
          table {
            border-collapse: collapse !important;
            width: 100% !important;
          }
          thead {
            display: table-header-group !important;
          }
          tfoot {
            display: table-footer-group !important;
          }
          tr, .print-avoid-break, .break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /* Dark-Modal-to-White-Paper Ink Saver (ONLY for dark-themed documents like ReportsHub specs) */
          .print-dark-converted .bg-slate-950,
          .print-dark-converted .bg-slate-900,
          .print-dark-converted .bg-slate-850,
          .print-dark-converted .bg-slate-800,
          .print-dark-converted .bg-slate-900\\/60,
          .print-dark-converted .bg-slate-950\\/60,
          .print-dark-converted .bg-slate-950\\/80,
          .print-dark-converted .bg-black,
          .print-dark-converted .bg-black\\/85,
          .print-dark-converted .bg-\\[\\#0f172a\\],
          .print-dark-converted .bg-\\[\\#071326\\],
          .print-dark-converted .bg-\\[\\#0a1b38\\] {
            background-color: #ffffff !important;
            background: #ffffff !important;
            color: #0f172a !important;
          }
          .print-dark-converted .text-white,
          .print-dark-converted .text-slate-100,
          .print-dark-converted .text-slate-200,
          .print-dark-converted .text-slate-300 {
            color: #0f172a !important;
          }
          .print-dark-converted .text-slate-400,
          .print-dark-converted .text-slate-500 {
            color: #334155 !important;
          }
          .print-dark-converted .border-slate-800,
          .print-dark-converted .border-slate-700,
          .print-dark-converted .border-slate-600,
          .print-dark-converted .border-slate-700\\/80 {
            border-color: #94a3b8 !important;
          }
          .print-dark-converted .bg-amber-950\\/40,
          .print-dark-converted .bg-amber-500\\/10,
          .print-dark-converted .bg-emerald-950\\/40,
          .print-dark-converted .bg-emerald-500\\/10,
          .print-dark-converted .bg-cyan-950\\/40,
          .print-dark-converted .bg-cyan-500\\/10 {
            background-color: #f8fafc !important;
            border-color: #94a3b8 !important;
          }
          .print-dark-converted .text-amber-400,
          .print-dark-converted .text-amber-300 {
            color: #b45309 !important;
          }
          .print-dark-converted .text-emerald-400,
          .print-dark-converted .text-emerald-300 {
            color: #047857 !important;
          }
          .print-dark-converted .text-cyan-400,
          .print-dark-converted .text-cyan-300 {
            color: #0369a1 !important;
          }
          .print-dark-converted thead tr {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
          }
          .print-dark-converted th,
          .print-dark-converted td {
            color: #0f172a !important;
            border-color: #cbd5e1 !important;
          }
        </style>
      </head>
      <body>
        <div class="print-document-sheet ${wrapperModeClass}">
          ${contentHtml}
        </div>
      </body>
    </html>
  `);
  iframeDoc.close();

  // Wait for any external fallback stylesheets, fonts, and images to settle before triggering print
  const triggerPrintWhenReady = async () => {
    try {
      const pendingLinks = Array.from(iframeDoc.querySelectorAll('link[rel="stylesheet"]')).map(
        (link) =>
          new Promise<void>((resolve) => {
            if ((link as HTMLLinkElement).sheet) {
              resolve();
              return;
            }
            link.addEventListener('load', () => resolve(), { once: true });
            link.addEventListener('error', () => resolve(), { once: true });
            setTimeout(resolve, 1200);
          })
      );

      const pendingImages = Array.from(iframeDoc.images || []).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
          setTimeout(resolve, 1200);
        });
      });

      const fontsReady = (iframeDoc as any).fonts?.ready
        ? Promise.race([(iframeDoc as any).fonts.ready, new Promise((r) => setTimeout(r, 800))])
        : Promise.resolve();

      await Promise.all([...pendingLinks, ...pendingImages, fontsReady]);

      const win = iframe.contentWindow;
      if (win) {
        await new Promise<void>((r) =>
          win.requestAnimationFrame(() => win.requestAnimationFrame(() => r()))
        );
        win.focus();
        win.print();
      }
    } catch (e) {
      console.warn('Iframe print error, falling back to window.print():', e);
      window.print();
    }
  };

  triggerPrintWhenReady();
};
