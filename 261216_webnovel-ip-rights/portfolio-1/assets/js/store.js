/* 공용 저장소: index.html과 admin.html이 localStorage 'w160171.v1' 하나를 함께 읽고 쓴다. */
(function () {
  'use strict';
  var MY = window.MY, KEY = 'w160171.v1', UI = 'w160171.ui', DAY = 864e5;
  MY.DAY = DAY;
  MY.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var read = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

  MY.load = function () { var s = read(KEY); if (!s || s.v !== 1) { s = MY.seed(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 공간이 없어도 화면은 연다 */ } } MY.s = s; return s; };
  // 저장 직전에 다시 읽어, 다른 탭에서 바꾼 내용을 덮어쓰지 않는다
  MY.save = function (fn) {
    var s = read(KEY) || MY.s, out = fn(s);
    try { localStorage.setItem(KEY, JSON.stringify(s)); MY.s = s; return out === undefined ? true : out; }
    catch (e) { if (MY.onSaveError) MY.onSaveError(function () { return MY.save(fn); }); return false; }
  };
  MY.ui = Object.assign({ lang: 'ko', view: 'list', saved: ['w04', 'w11', 'w07'], contact: null, sub: null, subAt: null, hits: [], me: 'a1' }, read(UI) || {});
  MY.saveUI = function (patch) { MY.ui = Object.assign({}, MY.ui, read(UI) || {}, patch); try { localStorage.setItem(UI, JSON.stringify(MY.ui)); return true; } catch (e) { return false; } };
  MY.resetAll = function () { localStorage.removeItem(KEY); localStorage.removeItem(UI); sessionStorage.clear(); };
  MY.id = function (s, p) { s.seq = (s.seq || 500) + 1; return p + s.seq; };

  /* 시간대 */
  var fc = {}, oc = {};
  var fmtr = function (tz) { return fc[tz] || (fc[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })); };
  MY.off = function (t, tz) { // 그 시각의 UTC 차이(분). 서머타임은 브라우저의 시간대 자료로 계산한다
    var k = tz + Math.floor(t / 9e5); if (oc[k] !== undefined) return oc[k];
    var p = {}; fmtr(tz).formatToParts(new Date(t)).forEach(function (x) { p[x.type] = +x.value; });
    return (oc[k] = Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 6e4) * 6e4) / 6e4));
  };
  MY.parts = function (t, tz) { var d = new Date(t + MY.off(t, tz) * 6e4); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), w: d.getUTCDay() }; };
  MY.utc = function (y, m, d, h, mi, tz) { var g = Date.UTC(y, m - 1, d, h, mi), r = g - MY.off(g, tz) * 6e4; return g - MY.off(r, tz) * 6e4; };
  var WK = ['일', '월', '화', '수', '목', '금', '토'], WE = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var two = function (n) { return ('0' + n).slice(-2); };
  MY.two = two; MY.WK = WK; MY.WE = WE; MY.ME = ME;
  MY.key = function (t, tz) { var p = MY.parts(t, tz); return p.y + '-' + two(p.m) + '-' + two(p.d); };
  MY.fmtT = function (t, tz) { var p = MY.parts(t, tz || MY.here); return two(p.h) + ':' + two(p.mi); };
  MY.fmtD = function (t, tz, lang, wd) { var p = MY.parts(t, tz || MY.here), yr = p.y !== new Date().getFullYear();
    if (lang === 'en') return ME[p.m - 1] + ' ' + p.d + (yr ? ', ' + p.y : '') + (wd ? ' (' + WE[p.w] + ')' : '');
    return (yr && !wd ? p.y + '년 ' : '') + p.m + '월 ' + p.d + '일' + (wd ? '(' + WK[p.w] + ')' : ''); };
  MY.fmtDT = function (t, tz, lang, wd) { return MY.fmtD(t, tz, lang, wd) + ' ' + MY.fmtT(t, tz); };
  MY.here = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch (e) { return 'Asia/Seoul'; } })();
  MY.city = function (tz, lang) { var z = MY.ZONES.filter(function (x) { return x[0] === tz; })[0]; return z ? z[lang === 'en' ? 2 : 1] : tz.split('/').pop().replace(/_/g, ' '); };
  MY.gmt = function (t, tz) { var o = MY.off(t, tz), a = Math.abs(o); return 'UTC' + (o < 0 ? '-' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + two(a % 60) : ''); };
  MY.tzOn = function (s, dateKey) { var r = (s.settings.trips || []).filter(function (x) { return x.from <= dateKey && dateKey <= x.to; })[0]; return r ? r.tz : s.settings.tz; };

  // from~to(UTC) 사이에 시작할 수 있는 5분 단위 시각. 영업시간·차단 시간·확정된 미팅·24시간 이내를 뺀다
  MY.openSlots = function (s, from, to) {
    var out = [], set = s.settings, len = set.len * 6e4, min = Date.now() + DAY;
    var busy = s.meetings.filter(function (m) { return m.state === 'ok' && m.slot; }).map(function (m) { return [m.slot, m.slot + len]; });
    for (var t = from - DAY; t < to + DAY; t += DAY) {
      var dk = MY.key(t, set.tz), tz = MY.tzOn(s, dk), a = dk.split('-').map(Number), h = set.hours[new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay()];
      if (!h) continue;
      var mk = function (x) { var q = x.split(':').map(Number); return MY.utc(a[0], a[1], a[2], q[0], q[1], tz); };
      var st = mk(h[0]), en = mk(h[1]), bl = busy.concat((set.blocks || []).filter(function (b) { return b.date === dk; }).map(function (b) { return [mk(b.from), mk(b.to)]; }));
      for (var x = st; x + len <= en; x += 3e5) { if (x < min || x < from || x >= to) continue; if (bl.some(function (b) { return x < b[1] && x + len > b[0]; })) continue; out.push(x); }
    }
    return out;
  };

  /* 조회 */
  MY.title = function (id, s) { return (s || MY.s).titles.filter(function (t) { return t.id === id; })[0]; };
  MY.contact = function (id, s) { return (s || MY.s).contacts.filter(function (c) { return c.id === id; })[0]; };
  MY.sub = function (id, s) { var r = null; (s || MY.s).genres.forEach(function (g) { g.subs.forEach(function (x) { if (x.id === id) r = x; }); }); return r || { id: id, ko: '미분류', en: 'Unsorted' }; };
  MY.live = function () { return MY.s.titles.filter(function (t) { return t.published && !t.trashed; }).sort(function (a, b) { return a.order - b.order; }); };
  MY.authors = function (t, lang) { var k = lang === 'en' ? 'en' : 'ko'; return (t.works.length ? t.works.map(function (w) { return w.author; }) : t.authors).map(function (a) { return a[k]; }); };
  MY.eps = function (t, lang) { if (!t.episodes) return ''; if (t.unit === 'story') return lang === 'en' ? t.episodes + ' stories' : t.episodes + '편'; return lang === 'en' ? t.episodes + ' episodes' : t.episodes + '화'; };
  MY.tname = function (t, lang) { return lang === 'en' ? t.en : t.ko; };
  MY.results = function (t) { var r = []; if (t.awards.length) r.push('award'); if (t.exports.length) r.push('export'); if (t.deals.length) r.push('adapt'); return r; };
  MY.sizeOf = function (b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB'; };
  MY.pending = function (s) { s = s || MY.s; return { leads: s.contacts.reduce(function (n, c) { return n + c.leads.filter(function (l) { return l.at > s.leadsSeen; }).length; }, 0), requests: s.requests.filter(function (r) { return r.state === 'new' && !r.deleted; }).length, meetings: s.meetings.filter(function (m) { return m.state === 'new'; }).length, submissions: s.submissions.filter(function (m) { return m.state === 'new'; }).length }; };

  /* 신청 접수 */
  var upsert = function (s, d, lang) {
    var now = Date.now(), em = d.email.trim().toLowerCase(), c = s.contacts.filter(function (x) { return x.email.toLowerCase() === em; })[0], merged = !!c;
    if (!c) { c = { id: MY.id(s, 'c'), name: em.split('@')[0], company: '', cc: '', email: em, lang: lang, role: '', memo: '', buyer: false, unsub: null, consents: [], mkt: false, mktAt: null, steps: [], leads: [] }; s.contacts.unshift(c); }
    c.company = d.company.trim(); if (!merged) c.name = c.company; c.cc = d.country; c.lang = lang;
    c.consents.push({ at: now, doc: '개인정보처리방침 ' + s.legal.privacy[0].v, lang: lang, kind: 'privacy', ok: true });
    if (d.mkt) { c.consents.push({ at: now, doc: '새 작품 소식 수신', lang: lang, kind: 'mkt', ok: true }); c.mkt = true; c.mktAt = now; c.unsub = null; }
    return { c: c, merged: merged };
  };
  var noti = function (s, kind, ref, text) { s.notis.unshift({ id: MY.id(s, 'o'), at: Date.now(), kind: kind, ref: ref, text: text, read: false }); };
  var lead = function (s, u, titles, lang) { u.c.leads.unshift({ at: Date.now(), titles: titles, lang: lang }); noti(s, 'leads', u.c.id, u.c.company + ' · 소개서 신청');
    var all = titles[0] === 'all', m = MY.fillTpl(s, 'brochure', lang, { '이름': u.c.name, '작품명': all ? (lang === 'en' ? 'our full catalogue' : '전체 작품') : titles.map(function (i) { return MY.tname(MY.title(i, s), lang); }).join(', '), '소개서 주소': location.href.split(/[#?]|index\.html|admin\.html/)[0] + 'index.html#/b/' + lang + '/' + titles.join(',') });
    MY.addMail(s, { to: u.c.email, name: u.c.name, tpl: 'brochure', subject: m.subject, body: m.body, by: '자동' }); };
  MY.addLead = function (d, lang) { return MY.save(function (s) { var u = upsert(s, d, lang); lead(s, u, d.titles, lang); return { merged: u.merged, id: u.c.id }; }); };
  MY.addRequest = function (d, lang) { return MY.save(function (s) { var u = upsert(s, d, lang), id = MY.id(s, 'r'); u.c.buyer = true;
    s.requests.unshift({ id: id, no: 'R-' + (1180 + s.requests.length - 22), at: Date.now(), contact: u.c.id, titles: d.titles.slice(), state: 'new', doneAt: null, files: [], route: null, deleted: false, withBrochure: !!d.brochure });
    noti(s, 'requests', id, u.c.company + ' · 원고 ' + d.titles.length + '편 요청'); if (d.brochure) lead(s, u, d.titles.slice(), lang); return { merged: u.merged, id: id }; }); };
  MY.addMeeting = function (d, lang) { return MY.save(function (s) { var u = upsert(s, d, lang), id = MY.id(s, 'mt'); u.c.buyer = true;
    s.meetings.unshift({ id: id, at: Date.now(), contact: u.c.id, tz: d.tz, slots: d.slots.slice().sort(), mode: d.mode, purpose: d.purpose, titles: d.titles || [], note: d.note || '', state: 'new', lang: lang });
    noti(s, 'meetings', id, u.c.company + ' · 미팅 신청'); return { merged: u.merged, id: id }; }); };
  MY.addSubmission = function (d) { return MY.save(function (s) { var id = MY.id(s, 's'), no = 'MY-' + (2614 + s.submissions.length - 13);
    s.submissions.unshift({ id: id, no: no, at: Date.now(), name: d.name, work: d.work, genre: d.genre, state: 'new', prev: 'new', email: d.email, phone: d.phone, birth: d.birth, guardian: d.guardian, intro: d.intro, files: d.files, views: [], gone: null });
    noti(s, 'submissions', id, d.name + ' · 원고 투고'); return { no: no }; }); };
  MY.limited = function () { var now = Date.now(), h = (MY.ui.hits || []).filter(function (t) { return now - t < 6e4; }); if (h.length >= 5) return true; MY.saveUI({ hits: h.concat(now) }); return false; };

  /* 메일 */
  MY.fillTpl = function (s, id, lang, v) { var t = s.templates.filter(function (x) { return x.id === id; })[0], f = function (x) { return x.replace(/\{([^}]+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; }); }; return lang === 'ko' ? { subject: f(t.sKo), body: f(t.bKo) } : { subject: f(t.sEn), body: f(t.bEn) }; };
  MY.addMail = function (s, m) { // 첨부 합계가 25MB를 넘으면 30일 내려받기 주소로 바꾼다
    var now = Date.now(), files = m.files || [], total = files.reduce(function (n, f) { var x = typeof f === 'string' ? s.files.filter(function (y) { return y.id === f; })[0] : f; return n + (x ? x.size : 0); }, 0);
    var rec = Object.assign({ id: MY.id(s, 'e'), at: now, cc: '', state: 'sent', reply: 'rights@moonyard.example', by: '윤서진' }, m, { files: files });
    if (total > 25 * 1048576) rec.link = { until: now + 30 * DAY };
    s.mails.unshift(rec); return rec;
  };
  MY.touchBrochure = function (s, id) { [id, 'all'].forEach(function (k) { var b = s.brochures[k] || (s.brochures[k] = { ver: 0, at: 0 }); b.ver++; b.at = Date.now(); }); };

  /* 표지: 그림 위에 제목을 글자로 얹는다 */
  MY.cover = function (t, lang, cls) {
    var en = lang === 'en', nm = MY.tname(t, lang), pos = (en && t.posEn) || (en && /^v/.test(t.pos) ? 'bl' : t.pos) || 'tl', v = /^v/.test(pos), n = nm.replace(/\s/g, '').length;
    var veil = t.ink ? '' : /^b/.test(pos) ? ' vb' : t.veil || (en && t.pos !== pos) ? ' vt' : '';
    return '<span class="cover ' + (cls || '') + (t.ink ? ' ink' : '') + veil + '" style="background-color:' + t.color + '"><img src="' + MY.esc(t.coverData || 'assets/img/cover-' + t.id + '.webp') + '" alt="' + MY.esc((en ? 'Cover of ' : '') + nm + (en ? '' : ' 표지')) + '" loading="lazy" onerror="this.remove()">' + (t.coverData ? '' :
      '<span class="ct p-' + pos + (v ? '' : n > 12 ? ' long' : n < 4 ? ' short' : '') + '"' + (t.top && !(en && t.posEn) ? ' style="top:' + t.top + '%"' : '') + ' aria-hidden="true"><b>' + MY.esc(nm) + '</b><i>' + MY.esc(MY.authors(t, lang).length > 1 ? (en ? 'Four authors' : '네 작가 합본') : MY.authors(t, lang)[0] || '') + '</i></span>') + '</span>';
  };

  /* 파일 만들기 */
  MY.download = function (name, data, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: type || 'application/octet-stream' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4e3); };
  var crcT = null, crc = function (b) { if (!crcT) { crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } } var r = -1; for (var i = 0; i < b.length; i++) r = crcT[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0; };
  MY.docx = function (paras) { // 압축하지 않은 zip으로 묶은 최소 docx
    var te = new TextEncoder(), x = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    var files = [['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + paras.map(function (p) { return '<w:p><w:r>' + (p[1] ? '<w:rPr><w:b/><w:sz w:val="' + p[1] + '"/></w:rPr>' : '') + '<w:t xml:space="preserve">' + x(p[0]) + '</w:t></w:r></w:p>'; }).join('') + '</w:body></w:document>']];
    var out = [], cen = [], pos = 0, le = function (a) { var r = []; a.forEach(function (p) { for (var i = 0; i < p[1]; i++) r.push((p[0] >>> (8 * i)) & 255); }); return new Uint8Array(r); };
    files.forEach(function (f) { var n = te.encode(f[0]), d = te.encode(f[1]), c = crc(d), h = [[20, 2], [2048, 2], [0, 2], [0, 2], [0x5C21, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
      out.push(le([[0x04034b50, 4]].concat(h)), n, d); cen.push(le([[0x02014b50, 4], [20, 2]].concat(h, [[0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]])), n); pos += 30 + n.length + d.length; });
    var cl = cen.reduce(function (a, b) { return a + b.length; }, 0); return new Blob(out.concat(cen, [le([[0x06054b50, 4], [0, 2], [0, 2], [3, 2], [3, 2], [cl, 4], [pos, 4], [0, 2]])]));
  };
  MY.copy = function (text) { var ok = function () { var a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { /* 복사 불가 */ } a.remove(); }; if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).catch(ok); else ok(); };

  /* 화면 공통: 알림 */
  MY.toast = function (msg, act, opt) {
    var b = document.getElementById('toast'); if (!b) { b = document.createElement('div'); b.id = 'toast'; b.setAttribute('role', 'status'); }
    (document.querySelector('dialog[open]') || document.body).appendChild(b); // 열린 창 뒤로 가려지지 않게
    b.innerHTML = '<p' + (opt && opt.testid ? ' data-testid="' + opt.testid + '"' : '') + '>' + MY.esc(msg) + '</p>' + (act ? '<button type="button">' + MY.esc(act[0]) + '</button>' : '');
    b.className = 'on'; if (act) b.querySelector('button').onclick = function () { b.className = ''; b.innerHTML = ''; act[1](); };
    clearTimeout(MY._tt); MY._tt = setTimeout(function () { b.className = ''; b.innerHTML = ''; }, opt && opt.stay ? 2e4 : act ? 7e3 : 4e3);
  };
  // 다시 그린 뒤 초점과 스크롤 자리를 지킨다
  MY.keep = function (fn) { var a = document.activeElement, id = a && a.id, f = !id && a && a.dataset && a.dataset.k, y = scrollY; fn(); var n = id ? document.getElementById(id) : f ? document.querySelector('[data-k="' + f + '"]') : null; if (n) n.focus({ preventScroll: true }); scrollTo(0, y); };
  MY.load();
})();
