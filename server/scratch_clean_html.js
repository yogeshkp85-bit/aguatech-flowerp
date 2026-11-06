function cleanHtml(text) {
  if (!text) return '';
  return text
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

console.log('CLEAN 1:', cleanHtml('</div> Priya'));
console.log('CLEAN 2:', cleanHtml('</span>&nbsp;&nbsp;M.Kalil </li>'));
console.log('CLEAN 3:', cleanHtml('</span>&nbsp;&nbsp;Hydraulic Two Wheeler Lift Or Ramp </li>'));
console.log('CLEAN 4:', cleanHtml('Carapur<br>  state - Goa<br>  country - IN </li>'));
