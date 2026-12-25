// Read-only inventory: Word text fragments are joined within each paragraph.
const fs = require('fs');
const path = require('path');
const PizZip = require('pizzip');
const root = 'D:\\Format tamplate mindik input website';
const input = fs.readFileSync(path.join(root, 'pemetaan-final-mindik.csv'), 'utf8').replace(/^\uFEFF/, '');
function parseCSV(s) {
  const rows = []; let row = [], field = '', inQuote = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuote) { if (c === '"' && s[i + 1] === '"') { field += '"'; i++; } else if (c === '"') inQuote = false; else field += c; }
    else if (c === '"') inQuote = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  const keys = rows.shift();
  return rows.filter(r => r.length === keys.length).map(r => Object.fromEntries(keys.map((k, i) => [k, r[i]])));
}
function decode(s) { return s.replace(/&#x([\da-f]+);|&#(\d+);|&(amp|lt|gt|quot|apos);/gi, (_, h, d, n) => h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(Number(d)) : ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[n.toLowerCase()]); }
const rows = parseCSV(input).filter(r => r.tindakan === 'IMPOR' && r.nomor !== '118');
if (rows.length !== 122) throw Error(`Expected 122 rows, got ${rows.length}`);
const inventory = rows.map(row => {
  const result = {nomor:row.nomor, kode:row.kode, judul:row.judul, kategori:row.kategori, file_relatif:row.file_relatif, tags:{}, issues:[]};
  try {
    const target = path.resolve(root, row.file_relatif);
    if (!target.toLowerCase().startsWith(root.toLowerCase() + path.sep)) throw Error('Path outside source directory');
    const zip = new PizZip(fs.readFileSync(target));
    for (const part of Object.keys(zip.files).filter(p => /^word\/(document|header\d+|footer\d+|footnotes|endnotes)\.xml$/.test(p))) {
      const xml = zip.file(part).asText(); const tags = new Set();
      for (const paragraph of xml.matchAll(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)) {
        let text = ''; for (const match of paragraph[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)) text += decode(match[1]);
        for (const match of text.matchAll(/\{([^{}\r\n]+)\}/g)) tags.add(match[1].trim());
      }
      result.tags[part] = [...tags].sort();
    }
  } catch (e) { result.issues.push(e.message); }
  return result;
});
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'audit-mindik-tag-inventory.json'), JSON.stringify(inventory, null, 2) + '\n');
console.log(`Inventoried ${inventory.length} files; ${inventory.filter(r => r.issues.length).length} errors.`);
