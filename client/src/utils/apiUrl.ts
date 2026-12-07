import axios from 'axios';

/**
 * Resolve full backend API URL so direct browser links (<a>, window.open) target the
 * Railway API backend cleanly even when the React client runs on Cloudflare Pages.
 */
export function buildApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (axios.defaults.baseURL) {
    return `${axios.defaults.baseURL.replace(/\/+$/, '')}${cleanPath}`;
  }
  if (typeof window !== 'undefined' && window.location.hostname.includes('pages.dev')) {
    return `https://aguatech-flowerp-production.up.railway.app${cleanPath}`;
  }
  return cleanPath;
}

/**
 * Download a binary/JSON/PDF endpoint via Axios blob so cross-origin downloads
 * save directly with the exact filename instead of opening a static SPA page.
 */
export async function downloadBackendFile(path: string, fallbackFilename: string): Promise<void> {
  const response = await axios.get(path, { responseType: 'blob' });
  const disposition = String(response.headers?.['content-disposition'] || '');
  const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
  const resolvedName = match?.[1] ? decodeURIComponent(match[1]) : fallbackFilename;

  const contentType = String(response.headers?.['content-type'] || 'application/octet-stream');
  const blobUrl = URL.createObjectURL(new Blob([response.data], { type: contentType }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = resolvedName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 15_000);
}

