/* 샘플 데이터(가상). 기준일: 오늘 2026.12.15, 전일자 2026.12.14 */
(function (W) {
  'use strict';
  var D = W.D = {};
  var NS = 'w160142.';
  D.TODAY = '2026.12.15';
  D.DATA_DAY = '2026.12.14';

  /* 저장 */
  D.load = function (k, def) { try { var v = localStorage.getItem(NS + k); return v ? JSON.parse(v) : clone(def); } catch (e) { return clone(def); } };
  D.save = function (k, v) { localStorage.setItem(NS + k, JSON.stringify(v)); };
  D.sget = function (k, def) { try { var v = sessionStorage.getItem(NS + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  D.sset = function (k, v) { sessionStorage.setItem(NS + k, JSON.stringify(v)); };
  D.resetAll = function () {
    [localStorage, sessionStorage].forEach(function (st) { Object.keys(st).forEach(function (k) { if (k.indexOf(NS) === 0) st.removeItem(k); }); });
  };
  function clone(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
  D.clone = clone;

  /* 날짜: 0 = 2026.10.01 */
  var BASE = Date.UTC(2026, 9, 1);
  D.dayIdx = function (s) { var p = s.split('.'); return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - BASE) / 864e5); };
  D.dayStr = function (i) { var d = new Date(BASE + i * 864e5); return d.getUTCFullYear() + '.' + pad(d.getUTCMonth() + 1) + '.' + pad(d.getUTCDate()); };
  D.dayShort = function (i) { return D.dayStr(i).slice(5); };
  D.weekday = function (i) { return '일월화수목금토'[new Date(BASE + i * 864e5).getUTCDay()]; };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  D.pad = pad;
  D.LAST = D.dayIdx(D.DATA_DAY); // 74

  /* 사람·고객사·매체 */
  D.PEOPLE = {
    yoon: { id: 'yoon', name: '윤서진', login: 'sj.yoon', mail: 'sj.yoon@solgil.example', team: '퍼포먼스 1팀', img: 'assets/img/person-yoon.webp', last: '2026.12.15 09:12' },
    park: { id: 'park', name: '박도현', login: 'dh.park', mail: 'dh.park@solgil.example', team: '퍼포먼스 1팀', img: 'assets/img/person-park.webp', last: '2026.12.15 08:47' },
    choi: { id: 'choi', name: '최하린', login: 'hr.choi', mail: 'hr.choi@solgil.example', team: '퍼포먼스 2팀', img: 'assets/img/person-choi.webp', last: '2026.12.14 18:20' },
    jung: { id: 'jung', name: '정민재', login: 'mj.jung', mail: 'mj.jung@solgil.example', team: '퍼포먼스 2팀', img: 'assets/img/person-jung.webp', last: '2026.12.15 09:03' },
    kang: { id: 'kang', name: '강수아', login: 'sa.kang', mail: 'sa.kang@solgil.example', team: '콘텐츠마케팅팀', img: 'assets/img/person-kang.webp', last: '2026.12.12 17:41' },
    lee: { id: 'lee', name: '이태오', login: 'to.lee', mail: 'to.lee@solgil.example', team: '영업기획팀', img: 'assets/img/person-lee.webp', last: '2026.12.11 10:15' }
  };
  D.ME = 'yoon';
  D.CLIENTS = [
    { id: 'barunchan', name: '바른찬푸드', biz: '반찬·간편식', owner: 'yoon', since: '2025.03', aov: 38420 },
    { id: 'onsaemi', name: '온새미 코스메틱', biz: '스킨케어', owner: 'yoon', since: '2024.11', aov: 52710 },
    { id: 'neulbom', name: '늘봄리빙', biz: '조명·소가구', owner: 'yoon', since: '2025.06', aov: 96380 },
    { id: 'daon', name: '다온펫', biz: '반려동물 용품', owner: 'yoon', since: '2025.09', aov: 41960 },
    { id: 'haru', name: '하루트래블', biz: '여행 상품', owner: 'park', since: '2024.05', aov: 98300 },
    { id: 'moafit', name: '모아핏', biz: '홈 트레이닝 용품', owner: 'choi', since: '2025.01', aov: 63870 }
  ];
  D.CLIENTS.forEach(function (c) { c.img = 'assets/img/client-' + c.id + '.webp'; });
  D.client = function (id) { for (var i = 0; i < D.CLIENTS.length; i++) if (D.CLIENTS[i].id === id) return D.CLIENTS[i]; return null; };
  D.MEDIA_SEED = [
    { id: 'naver', name: '네이버', api: '검색광고 API', status: 'ok', checked: '2026.12.15 06:00', idHint: '광고주 고객 ID 숫자 7자리 (예: 1907352)' },
    { id: 'google', name: '구글', api: 'Google Ads API', status: 'ok', checked: '2026.12.15 06:00', idHint: '고객 ID 000-000-0000 형식 (예: 482-917-3305)' },
    { id: 'meta', name: '메타', api: 'Marketing API', status: 'ok', checked: '2026.12.15 06:00', idHint: '광고 계정 ID act_ + 숫자 (예: act_2048193377)' }
  ];
  D.MEDIA_NAME = { naver: '네이버', google: '구글', meta: '메타' };
  D.MEDIA_ORDER = ['naver', 'google', 'meta'];
  D.ID_RULE = { naver: /^\d{7}$/, google: /^\d{3}-\d{3}-\d{4}$/, meta: /^act_\d{8,12}$/ };

  D.ACCOUNTS_SEED = [
    { id: 'a1', media: 'naver', acct: '1907352', client: 'barunchan', owner: 'yoon', enabled: true, since: '2025.03.10' },
    { id: 'a2', media: 'google', acct: '482-917-3305', client: 'onsaemi', owner: 'yoon', enabled: true, since: '2024.11.21' },
    { id: 'a3', media: 'meta', acct: 'act_1873520946', client: 'neulbom', owner: 'yoon', enabled: true, since: '2025.06.02' },
    { id: 'a4', media: 'naver', acct: '2214876', client: 'haru', owner: 'park', enabled: true, since: '2024.05.13' },
    { id: 'a5', media: 'google', acct: '731-552-0198', client: 'haru', owner: 'park', enabled: true, since: '2024.05.13' },
    { id: 'a6', media: 'meta', acct: 'act_339071528', client: 'daon', owner: 'park', enabled: true, since: '2025.09.08' },
    { id: 'a7', media: 'naver', acct: '1658093', client: 'moafit', owner: 'choi', enabled: true, since: '2025.01.15' },
    { id: 'a8', media: 'meta', acct: 'act_5127730619', client: 'moafit', owner: 'choi', enabled: true, since: '2025.01.15' },
    { id: 'a9', media: 'google', acct: '615-208-7731', client: 'daon', owner: 'choi', enabled: true, since: '2025.09.08' },
    { id: 'a10', media: 'naver', acct: '1382657', client: 'onsaemi', owner: 'jung', enabled: true, since: '2024.12.02' },
    { id: 'a11', media: 'meta', acct: 'act_6618209354', client: 'barunchan', owner: 'jung', enabled: true, since: '2025.04.17' },
    { id: 'a12', media: 'google', acct: '208-664-1957', client: 'neulbom', owner: 'kang', enabled: true, since: '2025.06.20' },
    { id: 'a13', media: 'naver', acct: '2731148', client: 'daon', owner: 'kang', enabled: true, since: '2026.12.14', fresh: true }
  ];

  /* 2026.12.15 06:00 실행분(2026.12.14 데이터) */
  D.JOBS_SEED = [
    { id: 'j1', acc: 'a1', start: '06:00:04', rows: 1286, dur: '38초', status: 'success' },
    { id: 'j2', acc: 'a2', start: '06:00:05', rows: 2417, dur: '51초', status: 'success' },
    { id: 'j3', acc: 'a3', start: '06:00:05', rows: 963, dur: '44초', status: 'success' },
    { id: 'j4', acc: 'a4', start: '06:00:07', rows: 3152, dur: '1분 12초', status: 'success' },
    { id: 'j5', acc: 'a5', start: '06:00:08', rows: 2788, dur: '57초', status: 'success' },
    { id: 'j6', acc: 'a6', start: '06:00:09', rows: 0, dur: '3초', status: 'failed', err: '토큰 만료(2026.12.13)' },
    { id: 'j7', acc: 'a7', start: '06:00:11', rows: 1539, dur: '41초', status: 'success' },
    { id: 'j8', acc: 'a8', start: '06:00:12', rows: 1107, dur: '46초', status: 'success' },
    { id: 'j9', acc: 'a9', start: '06:00:12', rows: 0, dur: '2분 30초', status: 'failed', err: 'API 호출 한도 초과(429) — 3회 재시도 후 중단' },
    { id: 'j10', acc: 'a10', start: '06:00:14', rows: 1874, dur: '39초', status: 'success' },
    { id: 'j11', acc: 'a11', start: '06:00:15', rows: 822, dur: '35초', status: 'success' },
    { id: 'j12', acc: 'a12', start: '06:00:16', rows: 0, dur: '4초', status: 'failed', err: '조회 권한 해제됨 — 매체 관리자 화면에서 권한 확인 필요' },
    { id: 'j13', acc: 'a13', start: '—', rows: 0, dur: '—', status: 'waiting', err: '2026.12.14 등록 — 2026.12.16 06:00 첫 수집' }
  ];
  D.LAST_COLLECT = '2026.12.15 06:02';

  D.METRICS_SEED = [
    { id: 'spend', name: '광고비', formula: '매체가 청구한 광고 집행 금액 합계', unit: '원', dp: 0 },
    { id: 'imp', name: '노출', formula: '광고가 화면에 표시된 횟수 합계', unit: '회', dp: 0 },
    { id: 'clicks', name: '클릭', formula: '광고 클릭 수 합계', unit: '회', dp: 0 },
    { id: 'ctr', name: 'CTR', formula: '클릭 ÷ 노출 × 100', unit: '%', dp: 2 },
    { id: 'cpc', name: 'CPC', formula: '광고비 ÷ 클릭', unit: '원', dp: 0 },
    { id: 'conv', name: '전환', formula: '구매 완료 전환 수 합계(매체 보고 기준)', unit: '건', dp: 0 },
    { id: 'cvr', name: '전환율', formula: '전환 ÷ 클릭 × 100', unit: '%', dp: 2 },
    { id: 'cpa', name: 'CPA', formula: '광고비 ÷ 전환', unit: '원', dp: 0 },
    { id: 'revenue', name: '매출', formula: '전환 매출 합계(매체 보고 기준)', unit: '원', dp: 0 },
    { id: 'roas', name: 'ROAS', formula: '매출 ÷ 광고비 × 100', unit: '%', dp: 0 }
  ];

  D.REPORTS_SEED = [
    { id: 'barunchan-202611', client: 'barunchan', from: '2026.11.01', to: '2026.11.30', author: 'yoon', status: 'done', saved: '2026.12.02 14:20', items: ['summary', 'media', 'trend', 'comment'], comment: '11월은 검색광고 비중을 늘리고 메타 리타게팅을 줄여 ROAS가 올랐습니다. 12월은 연말 선물세트 기획전에 맞춰 네이버 쇼핑검색 입찰을 조정합니다.' },
    { id: 'onsaemi-202611', client: 'onsaemi', from: '2026.11.01', to: '2026.11.30', author: 'jung', status: 'done', saved: '2026.12.02 10:05', items: ['summary', 'media', 'trend', 'comment'], comment: '블랙프라이데이 주간 구글 쇼핑 전환이 크게 늘었습니다.' },
    { id: 'neulbom-202611', client: 'neulbom', from: '2026.11.01', to: '2026.11.30', author: 'kang', status: 'draft', saved: '2026.12.01 17:48', items: ['summary', 'media', 'comment'], comment: '' },
    { id: 'haru-202611', client: 'haru', from: '2026.11.01', to: '2026.11.30', author: 'park', status: 'done', saved: '2026.12.01 11:32', items: ['summary', 'media', 'trend'], comment: '겨울 해외여행 예약 성수기로 CPA는 올랐지만 매출이 함께 늘었습니다.' },
    { id: 'moafit-202611', client: 'moafit', from: '2026.11.01', to: '2026.11.30', author: 'choi', status: 'done', saved: '2026.11.30 16:15', items: ['summary', 'media', 'trend', 'comment'], comment: '홈트 수요가 줄어드는 시기라 예산을 8% 줄였습니다.' },
    { id: 'daon-202610', client: 'daon', from: '2026.10.01', to: '2026.10.31', author: 'yoon', status: 'done', saved: '2026.11.03 09:40', items: ['summary', 'media', 'trend', 'comment'], comment: '첫 달 운영. 메타 신규 고객 캠페인 학습 기간이 끝났습니다.' }
  ];

  D.ROLES_SEED = {
    users: { yoon: 'admin', park: 'marketer', choi: 'marketer', jung: 'marketer', kang: 'marketer', lee: 'viewer' },
    access: {
      admin: ['dashboard', 'clients', 'reports', 'accounts', 'jobs', 'media-accounts', 'users', 'settings'],
      marketer: ['dashboard', 'clients', 'reports', 'accounts'],
      viewer: ['dashboard', 'clients', 'reports']
    }
  };
  D.ROLE_NAME = { admin: '관리자', marketer: '마케터', viewer: '열람자' };
  D.ROLE_DESC = { admin: '수집 현황·계정 전체·권한·설정까지 모두', marketer: '자기 매체 계정 등록, 대시보드·분석·보고서', viewer: '대시보드·분석·보고서 읽기만' };
  D.MENUS = [
    { id: 'dashboard', name: '통합 대시보드', page: 'index' }, { id: 'clients', name: '고객사 분석', page: 'index' },
    { id: 'reports', name: '고객사별 보고서', page: 'index' }, { id: 'accounts', name: '내 매체 계정', page: 'index' },
    { id: 'jobs', name: '수집 현황', page: 'admin' }, { id: 'media-accounts', name: '매체 계정 전체', page: 'admin' },
    { id: 'users', name: '사용자·권한', page: 'admin' }, { id: 'settings', name: '지표·매체 설정', page: 'admin' }
  ];
  D.SCHEDULE_SEED = { time: '06:00', autoRetry: true, notify: true };

  /* 상태 읽기 */
  D.accounts = function () { return D.load('accounts', D.ACCOUNTS_SEED); };
  D.jobs = function () { return D.load('jobs', D.JOBS_SEED); };
  D.lastCollect = function () { return D.load('lastCollect', D.LAST_COLLECT); };
  D.roles = function () { return D.load('roles', D.ROLES_SEED); };
  D.myRole = function () { return D.roles().users[D.ME]; };
  D.isAdmin = function () { return D.myRole() === 'admin'; };
  D.schedule = function () { return D.load('schedule', D.SCHEDULE_SEED); };
  D.media = function () { return D.load('media', D.MEDIA_SEED); };
  D.metrics = function () { return D.load('metrics', D.METRICS_SEED); };
  D.account = function (id) { var a = D.accounts(); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; };
  D.nextRun = function () { return '2026.12.16 ' + D.schedule().time; };

  /* 일자별 성과 생성(계정별, 결정적) */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var MP = { naver: { cpc: 512, ctr: 0.031 }, google: { cpc: 768, ctr: 0.036 }, meta: { cpc: 633, ctr: 0.0142 } };
  var cache = {};
  function series(acc) {
    if (cache[acc.id]) return cache[acc.id];
    var r = rng(hash(acc.id + acc.acct)), c = D.client(acc.client) || { aov: 50000 }, mp = MP[acc.media];
    var base = 180000 + r() * 640000, phase = r() * 6, cvr = 0.021 + r() * 0.026, trend = (r() - 0.35) * 0.004, out = [];
    for (var i = 0; i <= D.LAST; i++) {
      var wd = new Date(BASE + i * 864e5).getUTCDay(), wk = (wd === 0 || wd === 6) ? 1.12 : 1;
      var spend = Math.round(base * (1 + 0.22 * Math.sin(i / 4.3 + phase)) * (0.86 + r() * 0.28) * wk * (1 + trend * i));
      var cpc = mp.cpc * (0.85 + r() * 0.3), clicks = Math.round(spend / cpc), imp = Math.round(clicks / (mp.ctr * (0.8 + r() * 0.4)));
      var conv = Math.round(clicks * cvr * (0.75 + r() * 0.5)), revenue = Math.round(conv * c.aov * (0.82 + r() * 0.36));
      out.push({ spend: spend, imp: imp, clicks: clicks, conv: conv, revenue: revenue });
    }
    return (cache[acc.id] = out);
  }
  /* 계정이 그날 데이터를 가지고 있는가 */
  D.availability = function () {
    var jobs = D.jobs(), st = {};
    jobs.forEach(function (j) { st[j.acc] = j.status; });
    return st;
  };
  D.dayData = function (acc, i, avail) {
    if (acc.fresh) { return acc.collected && i === D.LAST ? series(acc)[i] : null; }
    if (i === D.LAST && avail && avail[acc.id] && avail[acc.id] !== 'success') return null;
    if (i > D.LAST || i < 0) return null;
    return series(acc)[i];
  };
  D.sum = function (accs, from, to) {
    var avail = D.availability(), t = { spend: 0, imp: 0, clicks: 0, conv: 0, revenue: 0 };
    accs.forEach(function (a) { for (var i = from; i <= to; i++) { var d = D.dayData(a, i, avail); if (d) { t.spend += d.spend; t.imp += d.imp; t.clicks += d.clicks; t.conv += d.conv; t.revenue += d.revenue; } } });
    return D.derive(t);
  };
  D.derive = function (t) {
    t.roas = t.spend ? t.revenue / t.spend * 100 : 0; t.ctr = t.imp ? t.clicks / t.imp * 100 : 0; t.cpc = t.clicks ? t.spend / t.clicks : 0;
    t.cvr = t.clicks ? t.conv / t.clicks * 100 : 0; t.cpa = t.conv ? t.spend / t.conv : 0; return t;
  };
  D.daily = function (accs, from, to, metric) {
    var avail = D.availability(), out = [];
    for (var i = from; i <= to; i++) {
      var t = { spend: 0, imp: 0, clicks: 0, conv: 0, revenue: 0 }, any = false;
      accs.forEach(function (a) { var d = D.dayData(a, i, avail); if (d) { any = true; t.spend += d.spend; t.imp += d.imp; t.clicks += d.clicks; t.conv += d.conv; t.revenue += d.revenue; } });
      D.derive(t); out.push(any ? t[metric] : null);
    }
    return out;
  };
  D.PERIODS = {
    yesterday: { name: '어제', from: D.LAST, to: D.LAST, pf: D.LAST - 1, pt: D.LAST - 1 },
    '7d': { name: '최근 7일', from: D.LAST - 6, to: D.LAST, pf: D.LAST - 13, pt: D.LAST - 7 },
    '30d': { name: '최근 30일', from: D.LAST - 29, to: D.LAST, pf: D.LAST - 59, pt: D.LAST - 30 },
    month: { name: '이번 달', from: D.dayIdx('2026.12.01'), to: D.LAST, pf: D.dayIdx('2026.11.01'), pt: D.dayIdx('2026.11.14') }
  };

  /* 표기 */
  D.won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  D.int = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  D.pct = function (n, dp) { return n.toFixed(dp === undefined ? 1 : dp) + '%'; };
  D.delta = function (cur, prev) { if (!prev) return null; return (cur - prev) / prev * 100; };
  D.fmtMetric = function (id, v) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var m = { spend: D.won, revenue: D.won, cpc: D.won, cpa: D.won, roas: function (x) { return D.pct(x, 0); }, ctr: function (x) { return D.pct(x, 2); }, cvr: function (x) { return D.pct(x, 2); }, conv: function (x) { return D.int(x) + '건'; }, imp: function (x) { return D.int(x) + '회'; }, clicks: function (x) { return D.int(x) + '회'; } };
    return (m[id] || D.int)(v);
  };
  D.nowHM = function () { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
})(window);
