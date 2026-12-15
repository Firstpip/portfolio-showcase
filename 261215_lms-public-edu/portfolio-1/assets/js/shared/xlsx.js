/* 엑셀(.xlsx)·CSV 읽기와 .xlsx 양식 쓰기. 외부 라이브러리 없이 브라우저의 DecompressionStream으로 압축을 푼다. */
(function (root) {
  'use strict';
  var S = root.S, X = S.xlsx = {}, BROKEN = '파일이 깨졌거나 엑셀 형식이 아닙니다. 엑셀에서 다시 저장해 올려 주세요.';

  function unzip(buf) {   // 파일 이름 → 내용을 푸는 함수
    var v = new DataView(buf), u = new Uint8Array(buf), e = buf.byteLength - 22, low = Math.max(0, e - 65535), out = {};
    while (e >= low && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < low) throw Error(BROKEN);
    for (var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); n--;) {
      if (v.getUint32(p, true) !== 0x02014b50) throw Error(BROKEN);
      var nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      out[name] = { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return function (name) {
      var f = out[name]; if (!f) return Promise.resolve(null);
      if (v.getUint32(f.at, true) !== 0x04034b50) throw Error(BROKEN);
      var s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), d = u.subarray(s, s + f.size);
      if (f.method === 0) return Promise.resolve(new TextDecoder().decode(d));
      if (f.method !== 8) throw Error(BROKEN);
      return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
  }
  function xml(t) { var d = new DOMParser().parseFromString(t, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw Error(BROKEN); return d; }
  var tags = function (n, t) { return [].slice.call(n.getElementsByTagNameNS('*', t)); };
  var text = function (n) { return tags(n, 't').filter(function (t) { return t.parentNode.localName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); };
  function col(ref) { var n = 0; ref.replace(/\d/g, '').split('').forEach(function (c) { n = n * 26 + c.charCodeAt(0) - 64; }); return n - 1; }

  function readXlsx(buf) {
    var get = unzip(buf);
    return Promise.all([get('xl/workbook.xml'), get('xl/_rels/workbook.xml.rels'), get('xl/sharedStrings.xml')]).then(function (r) {
      if (!r[0] || !r[1]) throw Error(BROKEN);
      var sh = tags(xml(r[0]), 'sheet')[0], id = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
      var rel = tags(xml(r[1]), 'Relationship').find(function (x) { return x.getAttribute('Id') === id; }); if (!rel) throw Error(BROKEN);
      var t = rel.getAttribute('Target'), strs = r[2] ? tags(xml(r[2]), 'si').map(text) : [];
      return get(t.charAt(0) === '/' ? t.slice(1) : 'xl/' + t).then(function (sheet) {
        if (!sheet) throw Error(BROKEN);
        return tags(xml(sheet), 'row').map(function (row) {
          var o = []; tags(row, 'c').forEach(function (c, i) {
            var k = c.getAttribute('t'), v = tags(c, 'v')[0], ref = c.getAttribute('r');
            o[ref ? col(ref) : i] = (k === 'inlineStr' ? text(c) : !v ? '' : k === 's' ? strs[+v.textContent] || '' : v.textContent).trim();
          });
          return Array.from(o, function (z) { return z || ''; });
        });
      });
    });
  }
  function readCsv(buf) {
    var t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('euc-kr').decode(buf); }   // 한글 엑셀이 저장한 CSV는 EUC-KR
    if (/[\u0000-\u0008]/.test(t)) throw Error(BROKEN);
    var rows = [[]], cell = '', q = false, end = function () { rows[rows.length - 1].push(cell.trim()); cell = ''; };
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c !== '"') cell += c; else if (t[i + 1] === '"') { cell += c; i++; } else q = false; }
      else if (c === '"') q = true; else if (c === ',') end(); else if (c === '\n') { end(); rows.push([]); } else if (c !== '\r') cell += c;
    }
    end(); return rows;
  }
  X.read = function (file) {   // → Promise<행[][]>. 첫 시트만 읽는다
    if (/\.xls$/i.test(file.name)) return Promise.reject(Error('예전 엑셀 형식(.xls)입니다. .xlsx로 다시 저장해 올려 주세요.'));
    return file.arrayBuffer().then(function (b) {
      if (/\.xlsx$/i.test(file.name)) return Promise.resolve(b).then(readXlsx).catch(function (e) { throw Error(e.message === BROKEN ? e.message : BROKEN); });
      if (/\.csv$/i.test(file.name)) return readCsv(b);
      throw Error('.xlsx나 .csv 파일만 올릴 수 있습니다.');
    });
  };

  /* 압축하지 않은 zip으로 .xlsx를 만든다. 모든 칸은 글자 형식(맨 앞 0 유지) */
  function crc(u) { var c = -1; for (var i = 0; i < u.length; i++) { c ^= u[i]; for (var k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return (c ^ -1) >>> 0; }
  function zip(files) {
    var E = new TextEncoder(), parts = [], dir = [], at = 0, size = 0;
    var head = function (sig, n) { var v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); return v; };
    files.forEach(function (f) {
      var nm = E.encode(f[0]), d = E.encode(f[1]), k = crc(d), h = head(0x04034b50, 30), c = head(0x02014b50, 46);
      [[h, 4], [c, 6]].forEach(function (z) { var v = z[0], o = z[1]; v.setUint16(o, 20, true); v.setUint16(o + 8, 0x5D8F, true); v.setUint32(o + 10, k, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, nm.length, true); });
      c.setUint16(4, 20, true); c.setUint32(42, at, true); parts.push(h, nm, d); dir.push(c, nm); at += 30 + nm.length + d.length; size += 46 + nm.length;
    });
    var e = head(0x06054b50, 22); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob(parts.concat(dir, [e]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  X.write = function (name, rows) {
    var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', O = 'http://schemas.openxmlformats.org/', M = O + 'spreadsheetml/2006/main', R = O + 'officeDocument/2006/relationships', P = O + 'package/2006/', A = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    var cells = rows.map(function (r, i) { return '<row r="' + (i + 1) + '">' + r.map(function (c, j) { return '<c r="' + String.fromCharCode(65 + j) + (i + 1) + '" s="1" t="inlineStr"><is><t>' + S.esc(c) + '</t></is></c>'; }).join('') + '</row>'; }).join('');
    return zip([
      ['[Content_Types].xml', H + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + A + 'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + A + 'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="' + A + 'styles+xml"/></Types>'],
      ['_rels/.rels', H + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', H + '<workbook xmlns="' + M + '" xmlns:r="' + R + '"><sheets><sheet name="' + S.esc(name) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', H + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', H + '<styleSheet xmlns="' + M + '"><fonts count="1"><font><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf numFmtId="49" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
      ['xl/worksheets/sheet1.xml', H + '<worksheet xmlns="' + M + '"><cols><col min="1" max="' + rows[0].length + '" width="20" style="1" customWidth="1"/></cols><sheetData>' + cells + '</sheetData></worksheet>']
    ]);
  };
})(window);
