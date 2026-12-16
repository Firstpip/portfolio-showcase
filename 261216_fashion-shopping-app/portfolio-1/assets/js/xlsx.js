/* 엑셀 파일 만들기(외부 라이브러리 없음). 관리자 [엑셀 다운로드]가 쓴다.
 *  XLSX.build([{name:'성과', rows:[['이름','값'],['발송',1234]]}]) → Uint8Array   첫 줄은 굵게, 숫자는 숫자 칸(#,##0, 소수는 0.0)으로 저장
 *  XLSX.download('마케팅성과_20261117-20261216.xlsx', sheets)  파일을 내려받는다 */
(function (root) {
'use strict';
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
const enc = new TextEncoder(), x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = (i) => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
function zip(files) {
  const out = [], dir = []; let off = 0; const le = (a) => { const b = []; a.forEach(([v, n]) => { for (let i = 0; i < n; i++) b.push(v >>> 8 * i & 255); }); return new Uint8Array(b); };
  files.forEach(([name, text]) => { const n = enc.encode(name), d = enc.encode(text), c = crc(d), h = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5D90, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]]; const l = le([[0x04034b50, 4]].concat(h)); out.push(l, n, d); dir.push(le([[0x02014b50, 4], [20, 2]].concat(h, [[0, 2], [0, 2], [0, 2], [0, 4], [off, 4]])), n); off += l.length + n.length + d.length; });
  const ds = dir.reduce((a, b) => a + b.length, 0); const all = out.concat(dir, le([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [ds, 4], [off, 4], [0, 2]])); const r = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; all.forEach((b) => { r.set(b, p); p += b.length; }); return r;
}
function sheet(rows) {
  const w = []; rows.forEach((r) => r.forEach((v, i) => { w[i] = Math.min(44, Math.max(w[i] || 8, [...String(v === null || v === undefined ? '' : v)].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1.1), 2))); }));
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${w.map((n, i) => `<col min="${i + 1}" max="${i + 1}" width="${n.toFixed(1)}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((v, i) => { const a = col(i) + (y + 1); if (v === null || v === undefined || v === '') return ''; return typeof v === 'number' && isFinite(v) ? `<c r="${a}" s="${Number.isInteger(v) ? 2 : 3}"><v>${v}</v></c>` : `<c r="${a}" t="inlineStr" s="${y ? 0 : 1}"><is><t xml:space="preserve">${x(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`;
}
const XLSX = {
  build(sheets) {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', O = 'http://schemas.openxmlformats.org/', R = O + 'officeDocument/2006/relationships', CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const nm = (s) => x(s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
    return zip([['[Content_Types].xml', `${H}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${H}<workbook xmlns="${O}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${nm(s)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${O}package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${H}<styleSheet xmlns="${O}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="170" formatCode="#,##0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" numFmtId="170" applyNumberFormat="1"/></cellXfs></styleSheet>`],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s.rows)])]);
  },
  download(file, sheets) { const u = URL.createObjectURL(new Blob([XLSX.build(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })), a = document.createElement('a'); a.href = u; a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
};
root.XLSX = XLSX; if (typeof module !== 'undefined' && module.exports) module.exports = XLSX;
})(typeof window !== 'undefined' ? window : globalThis);
