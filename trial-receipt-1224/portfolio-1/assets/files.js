/* 내보내기 파일 만들기 — CSV(엑셀 호환, UTF-8 BOM) · XLSX(무압축 ZIP) · 증빙 PDF(쪽마다 원본 사진 + 요약, JPEG 쪽) */
(function (root) {
  'use strict';
  var M = root.Moa;
  var COLS = ['번호', '그룹', '사용자', '사용일', '가맹점', '지출 유형', '공급가액', '부가세', '합계', '원천세', '실지급액', '상태', '승인자', '승인 시각'];
  function rowOf(r, i) {
    var ap = r.history.filter(function (h) { return h.action === 'approve'; }).pop();
    return [i + 1, M.group(r.groupId).name, M.person(r.userId).name, r.usedAt.slice(0, 10), r.merchant, r.type, r.supply, r.vat, r.total, r.withholding || 0, r.net != null ? r.net : r.total, M.STATUS[r.status], ap ? M.person(ap.by).name : '', ap ? ap.at.replace('T', ' ') : ''];
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function csv(rows) {
    var q = function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [COLS.join(',')].concat(rows.map(function (r, i) { return rowOf(r, i).map(q).join(','); }));
    return new Blob(['\ufeff' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  }
  /* ---- XLSX ---- */
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x5A21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x5A21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var csize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function xesc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function colName(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xlsx(rows, sheetName) {
    var data = [COLS].concat(rows.map(rowOf));
    var sd = data.map(function (row, ri) {
      return '<row r="' + (ri + 1) + '">' + row.map(function (v, ci) {
        var ref = colName(ci) + (ri + 1);
        if (typeof v === 'number' && ri > 0) return '<c r="' + ref + '"' + (ci >= 6 && ci <= 10 ? ' s="1"' : '') + '><v>' + v + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + (ri === 0 ? ' s="2"' : '') + '><is><t>' + xesc(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    var widths = [6, 22, 10, 12, 22, 10, 12, 10, 12, 10, 12, 8, 10, 18].map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('');
    return zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xesc(sheetName || '증빙') + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Malgun Gothic"/></font><font><b/><sz val="11"/><name val="Malgun Gothic"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf numFmtId="3" applyNumberFormat="1"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + widths + '</cols><sheetData>' + sd + '</sheetData></worksheet>' }
    ]);
  }
  /* ---- PDF ---- */
  var imgCache = {};
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
    return imgCache[src];
  }
  function b64bytes(d) { var s = atob(d.split(',')[1]); var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  async function pagePng(r, idx, total, title) {
    var W = 794, H = 1123, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    var F = '"DemoKit Sans KR", sans-serif';
    x.fillStyle = '#191e28'; x.font = '700 20px ' + F; x.fillText('증빙 ' + (idx + 1) + ' / ' + total + ' · ' + r.id, 48, 60);
    x.font = '400 12px ' + F; x.fillStyle = '#6b7380'; x.fillText(title, 48, 82);
    x.strokeStyle = '#e5e8eb'; x.beginPath(); x.moveTo(48, 96); x.lineTo(W - 48, 96); x.stroke();
    var photo = await loadImg('assets/img/' + r.img + '.webp');
    var pw = 330, ph = 440; x.drawImage(photo, 48, 120, pw, ph);
    var svg = M.receiptSvg(r).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" ');
    try { var ov = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); x.drawImage(ov, 48, 120, pw, ph); delete imgCache['data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)]; } catch (e) { /* 글자 겹침 실패 시 사진만 */ }
    var ap = r.history.filter(function (h) { return h.action === 'approve'; }).pop();
    var kv = [['그룹', M.group(r.groupId).name], ['사용자', M.person(r.userId).name], ['사용일시', M.dtFull(r.usedAt)], ['가맹점', r.merchant], ['지출 유형', r.type], ['공급가액', M.won(r.supply)], ['부가세', M.won(r.vat)], ['합계', M.won(r.total)]];
    if (r.type === '강사료') kv.push(['원천세 (' + r.rate + '%)', M.won(r.withholding)], ['실지급액', M.won(r.net)]);
    kv.push(['상태', M.STATUS[r.status]], ['승인', ap ? M.person(ap.by).name + ' · ' + M.dtFull(ap.at) : '-'], ['사용 목적', r.purpose || '-']);
    var y = 140;
    kv.forEach(function (p) { x.font = '400 13px ' + F; x.fillStyle = '#6b7380'; x.fillText(p[0], 410, y); x.font = '600 14px ' + F; x.fillStyle = '#191e28'; x.fillText(String(p[1]).slice(0, 26), 510, y); y += 30; });
    x.font = '700 13px ' + F; x.fillStyle = '#191e28'; x.fillText('처리 이력', 48, 600);
    y = 626; x.font = '400 12px ' + F;
    r.history.forEach(function (h) { x.fillStyle = '#4e5968'; x.fillText(M.dtFull(h.at) + '  ' + M.ACTION[h.action] + '  ' + ((M.person(h.by) || {}).name || '') + (h.note ? '  · ' + h.note.slice(0, 40) : ''), 48, y); y += 22; });
    x.fillStyle = '#aeb4bb'; x.font = '400 11px ' + F; x.fillText('모아영수 · 시연용 프로토타입 · 샘플 데이터', 48, H - 40);
    return b64bytes(c.toDataURL('image/jpeg', 0.72));
  }
  async function pdf(rows, title, onProgress) {
    if (document.fonts && document.fonts.load) { try { await document.fonts.load('700 20px "DemoKit Sans KR"'); await document.fonts.load('400 12px "DemoKit Sans KR"'); } catch (e) { /* */ } }
    var enc = new TextEncoder(), chunks = [], offs = [], len = 0;
    function push(b) { if (typeof b === 'string') b = enc.encode(b); chunks.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; push(n + ' 0 obj\n'); body.forEach(push); push('\nendobj\n'); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var n = rows.length, kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>']);
    for (var k = 0; k < n; k++) {
      var jpg = await pagePng(rows[k], k, n, title);
      var p = 3 + k * 3;
      var content = 'q 595 0 0 842 0 0 cm /Im0 Do Q';
      obj(p, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>']);
      obj(p + 1, ['<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream']);
      obj(p + 2, ['<< /Type /XObject /Subtype /Image /Width 794 /Height 1123 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n', jpg, '\nendstream']);
      if (onProgress) onProgress(k + 1, n);
    }
    var total = 3 + n * 3, xref = len;
    var x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var j = 1; j < total; j++) x += String(offs[j]).padStart(10, '0') + ' 00000 n \n';
    push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(chunks, { type: 'application/pdf' });
  }
  root.MoaFiles = { COLS: COLS, csv: csv, xlsx: xlsx, pdf: pdf, download: download, rowOf: rowOf };
})(window);
