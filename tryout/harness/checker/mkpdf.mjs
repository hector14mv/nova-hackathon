// Minimal PDF writer for test answers: plain text, Helvetica 11 pt, A4, wrapped by words. No dependencies.
export function textToPdf(text) {
  const wrap = (line, n = 92) => { const out = ['']; for (const w of line.split(/\s+/)) { const j = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (j.length > n && out.at(-1)) out.push(w); else out[out.length - 1] = j; } return out; };
  const lines = String(text).replace(/[^\x09\x0a\x0d\x20-\x7e]/g, c => ({ '“': '"', '”': '"', '’': "'", '–': '-', '—': '-', '→': '->', '€': 'EUR' }[c] ?? '?')).split('\n').flatMap(l => (l.trim() ? wrap(l) : ['']));
  const esc = s => s.replace(/[\\()]/g, m => '\\' + m), per = 60, pages = [];
  for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per));
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'], kids = [];
  for (const p of pages) {
    const body = `BT /F1 11 Tf 14 TL 56 790 Td ${p.map(l => `(${esc(l)}) Tj T*`).join(' ')} ET`;
    objs.push(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${objs.length} 0 R >>`);
    kids.push(`${objs.length} 0 R`);
  }
  objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
