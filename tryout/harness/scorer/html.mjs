// report.md -> report.html, so the report opens in a browser (readable tables, easy to screenshot). No dependencies.
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')
  .replace(/✅ pass/g, '<span class="ok">✅ pass</span>').replace(/❌ (fail|block)/g, '<span class="bad">❌ $1</span>').replace(/⚠️ warn/g, '<span class="warn">⚠️ warn</span>');

export function mdToHtml(md, title = 'Tryout harness') {
  const out = [], lines = md.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^#{1,3} /.test(l)) { const n = l.match(/^#+/)[0].length; out.push(`<h${n}>${inline(l.slice(n + 1))}</h${n}>`); }
    else if (l.startsWith('| ')) {
      const rows = []; while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]); i--;
      const cells = r => r.slice(1, -1).split(' | ').map(c => c.trim());
      out.push('<table><thead><tr>' + cells(rows[0]).map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.slice(2).map(r => '<tr>' + cells(r).map(c => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>');
    } else if (/^(- |\d+\. )/.test(l)) {
      const items = []; while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) items.push(lines[i++].replace(/^(- |\d+\. )/, '')); i--;
      out.push('<ul>' + items.map(x => `<li>${inline(x)}</li>`).join('') + '</ul>');
    } else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:16px/1.5 -apple-system,system-ui,sans-serif;max-width:1100px;margin:32px auto;padding:0 20px;color:#14213D;background:#fff}
h1{font-size:28px;margin-bottom:4px}h2{margin-top:36px;border-bottom:2px solid #14213D;padding-bottom:4px}h3{margin-top:24px}
table{border-collapse:collapse;width:100%;margin:8px 0 16px;font-size:14px}th,td{border:1px solid #d5d9e2;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f1f3f7}tr:nth-child(even) td{background:#fafbfc}code{background:#f1f3f7;padding:1px 4px;border-radius:4px}
.ok{color:#0b6b2e;font-weight:600}.bad{color:#a40e26;font-weight:600}.warn{color:#8a5a00;font-weight:600}</style><body>${out.join('\n')}</body></html>\n`;
}
