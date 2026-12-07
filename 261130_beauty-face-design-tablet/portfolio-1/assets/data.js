/* DAON FACE — 원장 앱(index.html)과 본사 콘솔(admin.html)이 함께 쓰는 데이터·도형 모듈.
 * 저장소: localStorage 'w159927.v1' (두 화면이 같은 키를 읽고 씀). 모든 값은 시연용 샘플이다.
 * 사진 기준점(landmarks)은 생성 이미지(1000×1200)를 보고 잰 좌표다.
 */
(function (root) {
  'use strict';
  var KEY = 'w159927.v1';
  var MM_IPD = 62; // 동공 간 거리 62mm 가정

  // ---------- 사진과 기준점 ----------
  // brR = 고객 오른쪽 눈썹(화면 왼쪽), brL = 고객 왼쪽 눈썹(화면 오른쪽). h 앞머리 · p 눈썹 산 · t 꼬리
  var PHOTOS = {
    'kim-front': { src: 'assets/img/face-kim-front.webp', skin: '#E2D2C6',
      lm: { brR: { h: [452, 352], p: [380, 326], t: [300, 357] }, brL: { h: [547, 350], p: [620, 323], t: [702, 355] },
        eyeR: [390, 405], eyeL: [615, 405], lip: { cR: [417, 661], cL: [582, 660], ut: [500, 627], m: [500, 657], lb: [500, 692] },
        hair: 170, chin: 796, faceR: 256, faceL: 750, nose: 575, cx: 500 } },
    'midway': { src: 'assets/img/face-midway.webp', skin: '#DFC4B1',
      lm: { brR: { h: [447, 395], p: [370, 365], t: [285, 402] }, brL: { h: [552, 392], p: [640, 359], t: [722, 397] },
        eyeR: [375, 450], eyeL: [628, 447], lip: { cR: [420, 736], cL: [594, 734], ut: [502, 704], m: [502, 732], lb: [502, 764] },
        hair: 180, chin: 870, faceR: 224, faceL: 784, nose: 630, cx: 502 } },
    'case-02': { src: 'assets/img/face-case-02.webp', skin: '#E6D0BE',
      lm: { brR: { h: [464, 376], p: [380, 356], t: [304, 380] }, brL: { h: [540, 376], p: [624, 354], t: [700, 380] },
        eyeR: [390, 426], eyeL: [614, 426], lip: { cR: [426, 666], cL: [580, 666], ut: [500, 646], m: [500, 670], lb: [500, 700] },
        hair: 190, chin: 800, faceR: 240, faceL: 770, nose: 590, cx: 502 } },
    'case-03': { src: 'assets/img/face-case-03.webp', skin: '#E0C0AC',
      lm: { brR: { h: [464, 352], p: [400, 336], t: [324, 364] }, brL: { h: [544, 352], p: [610, 336], t: [680, 360] },
        eyeR: [396, 414], eyeL: [600, 414], lip: { cR: [426, 650], cL: [574, 650], ut: [500, 624], m: [500, 650], lb: [500, 676] },
        hair: 200, chin: 780, faceR: 270, faceL: 740, nose: 556, cx: 502 } },
    'case-04': { src: 'assets/img/face-case-04.webp', skin: '#DFBCA5',
      lm: { brR: { h: [464, 366], p: [390, 356], t: [330, 370] }, brL: { h: [540, 366], p: [610, 354], t: [670, 370] },
        eyeR: [410, 416], eyeL: [590, 416], lip: { cR: [440, 636], cL: [570, 636], ut: [505, 616], m: [505, 636], lb: [505, 660] },
        hair: 200, chin: 750, faceR: 300, faceL: 720, nose: 556, cx: 502 } },
    'case-05': { src: 'assets/img/face-case-05.webp', skin: '#E5C9B6',
      lm: { brR: { h: [464, 370], p: [396, 354], t: [324, 380] }, brL: { h: [536, 370], p: [610, 352], t: [684, 376] },
        eyeR: [400, 426], eyeL: [600, 426], lip: { cR: [430, 660], cL: [576, 660], ut: [502, 640], m: [502, 662], lb: [502, 690] },
        hair: 190, chin: 790, faceR: 270, faceL: 740, nose: 586, cx: 502 } },
    'case-06': { src: 'assets/img/face-case-06.webp', skin: '#E2D2C6',
      lm: { brR: { h: [466, 376], p: [400, 360], t: [320, 380] }, brL: { h: [540, 376], p: [612, 360], t: [684, 380] },
        eyeR: [410, 434], eyeL: [604, 434], lip: { cR: [430, 666], cL: [580, 666], ut: [504, 644], m: [504, 666], lb: [504, 696] },
        hair: 210, chin: 790, faceR: 250, faceL: 756, nose: 590, cx: 504 } }
  };

  var BROW_COLORS = [
    { id: 'natural-brown', name: '내추럴 브라운', hex: '#6B4A35' },
    { id: 'ash-brown', name: '애쉬 브라운', hex: '#5E5650' },
    { id: 'dark-brown', name: '다크 브라운', hex: '#3F2A1F' },
    { id: 'soft-black', name: '소프트 블랙', hex: '#2A2523' },
    { id: 'gray-brown', name: '그레이 브라운', hex: '#7A6B60' }
  ];
  var LIP_COLORS = [
    { id: 'coral', name: '코랄', hex: '#E8625A' },
    { id: 'rose', name: '로즈', hex: '#C9506B' },
    { id: 'nude', name: '누드 베이지', hex: '#C98872' },
    { id: 'cherry', name: '체리 레드', hex: '#B3122E' },
    { id: 'dry-rose', name: '말린 장미', hex: '#A85A5E' }
  ];
  var BROW_SHAPES = [
    { id: 'straight', name: '일자' }, { id: 'soft-arch', name: '소프트 아치' }, { id: 'high-arch', name: '하이 아치' },
    { id: 'round', name: '라운드' }, { id: 'flat-thick', name: '도톰 일자' }, { id: 'tail-up', name: '꼬리 올림' }
  ];
  var LIP_SHAPES = [
    { id: 'gradient', name: '그라데이션' }, { id: 'full', name: '풀립' }, { id: 'natural', name: '내추럴' }, { id: 'glossy', name: '선명 광택' }
  ];

  function seed() {
    var today = '2026-12-07';
    return {
      version: 1,
      session: { loggedIn: true, shopId: 'shop-1' },
      shops: [
        { id: 'shop-1', owner: '한지윤', shop: '다온뷰티 성수점', status: 'active', lastSeen: '2026-12-07 13:58', loginId: 'hanjiyun@daon.demo' },
        { id: 'shop-2', owner: '오세라', shop: '세라브로우 판교점', status: 'active', lastSeen: '2026-12-06 18:20', loginId: 'ohsera@daon.demo' },
        { id: 'shop-3', owner: '문가현', shop: '가현뷰티랩 부산점', status: 'paused', lastSeen: '2026-11-28 11:05', loginId: 'moongh@daon.demo' }
      ],
      styles: [
        { id: 'brow-straight', ownerId: 'shop-1', part: 'brow', name: '내추럴 일자', shape: 'straight', thickness: 45, arch: 40, length: 50, color: '#6B4A35', public: true, updatedAt: '2026-11-12' },
        { id: 'brow-soft-arch', ownerId: 'shop-1', part: 'brow', name: '소프트 아치', shape: 'soft-arch', thickness: 45, arch: 55, length: 52, color: '#5E5650', public: true, updatedAt: '2026-11-12' },
        { id: 'brow-high-arch', ownerId: 'shop-1', part: 'brow', name: '하이 아치', shape: 'high-arch', thickness: 40, arch: 60, length: 55, color: '#3F2A1F', public: true, updatedAt: '2026-11-20' },
        { id: 'brow-round', ownerId: 'shop-1', part: 'brow', name: '라운드', shape: 'round', thickness: 50, arch: 50, length: 48, color: '#6B4A35', public: true, updatedAt: '2026-11-20' },
        { id: 'brow-flat-thick', ownerId: 'shop-1', part: 'brow', name: '도톰 일자', shape: 'flat-thick', thickness: 65, arch: 35, length: 52, color: '#2A2523', public: true, updatedAt: '2026-12-01' },
        { id: 'brow-tail-up', ownerId: 'shop-1', part: 'brow', name: '꼬리 올림', shape: 'tail-up', thickness: 42, arch: 55, length: 56, color: '#5E5650', public: true, updatedAt: '2026-12-03' },
        { id: 'lip-gradient-coral', ownerId: 'shop-1', part: 'lip', name: '그라데이션 코랄', shape: 'gradient', thickness: 50, arch: 50, length: 50, color: '#E8625A', public: true, updatedAt: '2026-11-15' },
        { id: 'lip-full-rose', ownerId: 'shop-1', part: 'lip', name: '풀립 로즈', shape: 'full', thickness: 62, arch: 52, length: 52, color: '#C9506B', public: true, updatedAt: '2026-11-15' },
        { id: 'lip-mlbb-nude', ownerId: 'shop-1', part: 'lip', name: 'MLBB 누드', shape: 'natural', thickness: 50, arch: 50, length: 50, color: '#C98872', public: true, updatedAt: '2026-11-22' },
        { id: 'lip-cherry', ownerId: 'shop-1', part: 'lip', name: '체리 레드', shape: 'glossy', thickness: 52, arch: 55, length: 50, color: '#B3122E', public: true, updatedAt: '2026-12-02' },
        { id: 'brow-s2-feather', ownerId: 'shop-2', part: 'brow', name: '결 살린 자연눈썹', shape: 'soft-arch', thickness: 40, arch: 45, length: 50, color: '#6B4A35', public: true, updatedAt: '2026-11-30' },
        { id: 'brow-s2-bold', ownerId: 'shop-2', part: 'brow', name: '선명 일자', shape: 'flat-thick', thickness: 60, arch: 30, length: 52, color: '#2A2523', public: true, updatedAt: '2026-11-30' },
        { id: 'lip-s2-peach', ownerId: 'shop-2', part: 'lip', name: '피치 그라데이션', shape: 'gradient', thickness: 50, arch: 50, length: 50, color: '#E8625A', public: true, updatedAt: '2026-11-30' },
        { id: 'brow-s3-round', ownerId: 'shop-3', part: 'brow', name: '부드러운 라운드', shape: 'round', thickness: 48, arch: 50, length: 48, color: '#7A6B60', public: true, updatedAt: '2026-11-10' }
      ],
      customers: [
        { id: 'cu-1', name: '김서연', photo: 'kim-front', phone: '010-0000-1101' },
        { id: 'cu-2', name: '이하은', photo: 'case-02', phone: '010-0000-1102' },
        { id: 'cu-3', name: '박미경', photo: 'case-03', phone: '010-0000-1103' },
        { id: 'cu-4', name: '정민준', photo: 'case-04', phone: '010-0000-1104' },
        { id: 'cu-5', name: '최은숙', photo: 'case-05', phone: '010-0000-1105' },
        { id: 'cu-6', name: '윤지아', photo: 'case-06', phone: '010-0000-1106' }
      ],
      cases: [
        mkCase('case-6', 'cu-6', '2026-12-06', null, 'lip-full-rose', 'done', '입술 반영구 1회차 완료. 2주 뒤 리터치 예약.'),
        mkCase('case-5', 'cu-4', '2026-12-05', 'brow-flat-thick', null, 'consult', '남성 눈썹 정리. 숱 많은 꼬리 쪽 정리 희망.'),
        mkCase('case-4', 'cu-5', '2026-12-03', 'brow-soft-arch', null, 'done', '눈썹 산이 좌우 다름 — 왼쪽 산 낮춰 시술.'),
        mkCase('case-3', 'cu-3', '2026-11-29', 'brow-round', 'lip-mlbb-nude', 'done', '눈썹 결 시술 + 입술 MLBB.'),
        mkCase('case-2', 'cu-2', '2026-11-27', 'brow-straight', 'lip-gradient-coral', 'consult', '자연스러운 일자 선호, 입술은 다음 방문.'),
        mkCase('case-1', 'cu-1', '2026-11-20', 'brow-straight', null, 'consult', '첫 상담. 얇고 옅은 눈썹 — 일자 기본형 제안.')
      ],
      consult: { current: defaultConsult() },
      capture: {
        photos: [
          { id: 'ph-1', photo: 'case-02', customerId: 'cu-2', time: '10:12', kind: '정면' },
          { id: 'ph-2', photo: 'case-03', customerId: 'cu-3', time: '11:30', kind: '정면' },
          { id: 'ph-3', photo: 'case-05', customerId: 'cu-5', time: '13:05', kind: '정면' },
          { id: 'ph-4', photo: 'kim-front', customerId: 'cu-1', time: '14:02', kind: '정면' }
        ],
        selected: 'ph-4', received: 0, today: today
      },
      guides: [
        { id: 'g-1', title: '눈썹 황금비 가이드 v2', part: 'brow', desc: '앞머리는 콧볼 바깥선, 산은 눈동자 바깥선, 꼬리는 콧볼–눈꼬리 연장선에 둡니다. 산 높이 차는 1.0mm 이내를 기준으로 합니다.', file: 'brow-golden-ratio-v2.pdf', date: '2026-11-02' },
        { id: 'g-2', title: '입술 라인 가이드', part: 'lip', desc: '입꼬리 좌우 높이 차 0.5mm 이내, 윗입술:아랫입술 두께비 1:1.3~1.6을 권장합니다.', file: 'lip-line-guide.pdf', date: '2026-11-10' },
        { id: 'g-3', title: '시술 중 대칭 체크 순서', part: 'brow', desc: '① 정면 사진 촬영 → ② 중심선 기준 앞머리 거리 확인 → ③ 산 높이 확인 → ④ 꼬리 끝 높이 확인 순서로 점검합니다.', file: 'symmetry-check.pdf', date: '2026-11-18' }
      ],
      guide: { last: null }
    };
  }
  function mkCase(id, cu, date, brow, lip, status, memo) {
    var c = defaultConsult();
    c.browStyleId = brow; c.lipStyleId = lip;
    return { id: id, customerId: cu, date: date, browStyleId: brow, lipStyleId: lip, design: c, status: status, memo: memo };
  }
  function adj(t, a, l) { return { thickness: t, arch: a, length: l }; }
  function defaultConsult() {
    return { customerId: 'cu-1', photo: 'kim-front', browStyleId: 'brow-straight', lipStyleId: null, side: 'both',
      brow: { R: adj(45, 40, 50), L: adj(45, 40, 50) }, browColor: '#6B4A35',
      lip: { R: adj(50, 50, 50), L: adj(50, 50, 50) }, lipColor: '#E8625A', mode: 'after', savedAt: null };
  }

  // ---------- 저장소 ----------
  var Store = {
    key: KEY,
    load: function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
      if (raw) { try { var d = JSON.parse(raw); if (d && d.version === 1) return d; } catch (e) { /* 손상 → 새로 */ } }
      var s = seed(); Store.save(s); return s;
    },
    save: function (d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 저장 불가 환경 */ } },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) { } },
    seed: seed
  };

  // ---------- 도형 ----------
  var SHAPES = {
    'straight': { p: 0.62, h: 0.07, fall: 1.4, drop: 0.03, w: 1 },
    'soft-arch': { p: 0.6, h: 0.13, fall: 1.6, drop: 0.04, w: 1 },
    'high-arch': { p: 0.58, h: 0.21, fall: 1.2, drop: 0.05, w: 0.95 },
    'round': { p: 0.5, h: 0.15, fall: 2.0, drop: 0.02, w: 1 },
    'flat-thick': { p: 0.7, h: 0.05, fall: 1.6, drop: 0.02, w: 1.3 },
    'tail-up': { p: 0.82, h: 0.15, fall: 2.2, drop: -0.02, w: 0.95 }
  };
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  // 눈썹 윤곽: b={h,t}, a={thickness,arch,length} → 점 배열
  function browPoly(b, shape, a) {
    var H = b.h, T = b.t, S = SHAPES[shape] || SHAPES.straight;
    var dx = T[0] - H[0], dy = T[1] - H[1], L0 = Math.hypot(dx, dy) || 1;
    var L = L0 * (0.92 + num(a.length, 50) / 100 * 0.26);
    var ux = dx / L0, uy = dy / L0, nx = -uy, ny = ux;
    if (ny > 0) { nx = -nx; ny = -ny; }
    var h = S.h * (0.45 + num(a.arch, 50) / 100 * 1.1);
    var base = (0.085 + num(a.thickness, 50) / 100 * 0.11) * S.w;
    var p = S.p, N = 30, top = [], bot = [], spine = [];
    for (var i = 0; i <= N; i++) {
      var s = i / N, q = (s - p) / (1 - p);
      var up = s <= p ? h * (1 - Math.pow(1 - s / p, 2)) : h * (1 - Math.pow(q, S.fall)) - S.drop * q * q;
      var w = s < 0.12 ? base * (0.72 + 0.28 * s / 0.12) : s <= p ? base : base * (1 - 0.8 * Math.pow(q, 1.3));
      var cx = H[0] + ux * s * L + nx * up * L, cy = H[1] + uy * s * L + ny * up * L;
      spine.push([cx, cy, w * L, nx, ny, ux, uy]);
      top.push([cx + nx * w * L * 0.55, cy + ny * w * L * 0.55]);
      bot.push([cx - nx * w * L * 0.45, cy - ny * w * L * 0.45]);
    }
    return { pts: top.concat(bot.reverse()), spine: spine, L: L };
  }
  function polyD(pts) {
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var i = 1; i < pts.length; i++) d += 'L' + f(pts[i][0]) + ' ' + f(pts[i][1]);
    return d + 'Z';
  }
  function f(v) { return Math.round(v * 10) / 10; }
  // 자연 눈썹(가림용) 윤곽
  function naturalBrowD(b) {
    var H = b.h, P = b.p, T = b.t, pts = [], L = Math.hypot(T[0] - H[0], T[1] - H[1]);
    var cxp = [2 * P[0] - (H[0] + T[0]) / 2, 2 * P[1] - (H[1] + T[1]) / 2];
    var topP = [], botP = [];
    for (var i = 0; i <= 20; i++) {
      var s = i / 20, x = (1 - s) * (1 - s) * H[0] + 2 * (1 - s) * s * cxp[0] + s * s * T[0], y = (1 - s) * (1 - s) * H[1] + 2 * (1 - s) * s * cxp[1] + s * s * T[1];
      var w = L * (0.13 - 0.05 * s);
      topP.push([x, y - w * 0.62]); botP.push([x, y + w * 0.5]);
    }
    pts = topP.concat(botP.reverse());
    return polyD(pts);
  }
  // 입술 윤곽: m={cR,cL,ut,m,lb}, aR/aL 좌우 조절, shape
  function lipPaths(m, shape, aR, aL) {
    var cx = (m.cR[0] + m.cL[0]) / 2, W = m.cL[0] - m.cR[0];
    var vol = shape === 'full' ? 1.14 : shape === 'natural' ? 0.98 : 1;
    function side(a, sign, c) {
      var wf = 0.93 + num(a.length, 50) / 100 * 0.14;
      var lift = (num(a.arch, 50) - 50) / 50 * W * 0.04;
      var v = (0.84 + num(a.thickness, 50) / 100 * 0.32) * vol;
      return { x: cx + sign * W / 2 * wf, y: c[1] - lift, v: v };
    }
    var R = side(aR, -1, m.cR), Lc = side(aL, 1, m.cL);
    var mid = m.m[1], upH = mid - m.ut[1], loH = m.lb[1] - mid;
    var vR = R.v, vL = Lc.v, vC = (vR + vL) / 2;
    var peakY = function (v) { return mid - upH * v * 1.04; };
    var dipY = mid - upH * vC * 0.84;
    var pR = [cx - W * 0.17, peakY(vR)], pL = [cx + W * 0.17, peakY(vL)];
    var innerR = mid + W * 0.012, ctl = W * 0.26;
    var inner = 'C' + f(cx + ctl) + ' ' + f(innerR) + ' ' + f(cx - ctl) + ' ' + f(innerR) + ' ' + f(R.x) + ' ' + f(R.y);
    var upper = 'M' + f(R.x) + ' ' + f(R.y) +
      'C' + f(R.x + W * 0.12) + ' ' + f(R.y - upH * 0.5) + ' ' + f(pR[0] - W * 0.12) + ' ' + f(pR[1]) + ' ' + f(pR[0]) + ' ' + f(pR[1]) +
      'Q' + f(cx - W * 0.05) + ' ' + f(pR[1]) + ' ' + f(cx) + ' ' + f(dipY) +
      'Q' + f(cx + W * 0.05) + ' ' + f(pL[1]) + ' ' + f(pL[0]) + ' ' + f(pL[1]) +
      'C' + f(pL[0] + W * 0.12) + ' ' + f(pL[1]) + ' ' + f(Lc.x - W * 0.12) + ' ' + f(Lc.y - upH * 0.5) + ' ' + f(Lc.x) + ' ' + f(Lc.y) + inner + 'Z';
    var lowY = mid + loH * vC, ly0 = (R.y + Lc.y) / 2, lyc = ly0 + (lowY - ly0) / 0.75;
    var lower = 'M' + f(R.x) + ' ' + f(R.y) +
      'C' + f(cx - W * 0.32) + ' ' + f(lyc) + ' ' + f(cx + W * 0.32) + ' ' + f(lyc) + ' ' + f(Lc.x) + ' ' + f(Lc.y) +
      'C' + f(cx + ctl) + ' ' + f(innerR) + ' ' + f(cx - ctl) + ' ' + f(innerR) + ' ' + f(R.x) + ' ' + f(R.y) + 'Z';
    return { upper: upper, lower: lower, cx: cx, mid: mid, W: W, lowY: lowY, topY: Math.min(pR[1], pL[1]), R: R, L: Lc };
  }

  var uid = 0;
  // 사진 위 디자인 오버레이(SVG 문자열). opt: {brow:true, lip:true, conceal:true, outlineSide:'L'|'R'|null, clipX:null}
  function overlaySVG(photoKey, design, styles, opt) {
    opt = opt || {}; uid++;
    var P = PHOTOS[photoKey]; if (!P) return '';
    var lm = P.lm, out = '', id = 'ov' + uid;
    var bs = findStyle(styles, design.browStyleId), ls = findStyle(styles, design.lipStyleId);
    out += '<defs><filter id="' + id + 'b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
      '<filter id="' + id + 'c" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>' +
      '<filter id="' + id + 'l" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>';
    if (ls && ls.shape === 'gradient') {
      out += '<radialGradient id="' + id + 'g" cx="50%" cy="50%" r="55%"><stop offset="0" stop-color="' + design.lipColor + '" stop-opacity=".95"/><stop offset=".55" stop-color="' + design.lipColor + '" stop-opacity=".7"/><stop offset="1" stop-color="' + design.lipColor + '" stop-opacity=".08"/></radialGradient>';
    }
    out += '</defs>';
    if (opt.brow !== false && bs) {
      if (opt.conceal !== false) {
        out += '<g filter="url(#' + id + 'c)" opacity=".88" fill="' + P.skin + '"><path d="' + naturalBrowD(lm.brR) + '"/><path d="' + naturalBrowD(lm.brL) + '"/></g>';
      }
      ['R', 'L'].forEach(function (sd) {
        var b = sd === 'R' ? lm.brR : lm.brL;
        var g = browPoly(b, bs.shape, design.brow[sd]);
        out += '<g class="ov-brow" data-side="' + sd + '" style="mix-blend-mode:multiply">' +
          '<path d="' + polyD(g.pts) + '" fill="' + design.browColor + '" opacity=".78" filter="url(#' + id + 'b)"/>' + hairs(g, design.browColor) + '</g>';
        if (opt.outlineSide === sd) {
          out += '<path class="ov-outline" d="' + polyD(g.pts) + '" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/>';
        }
      });
    }
    if (opt.lip !== false && ls) {
      var lp = lipPaths(lm.lip, ls.shape, design.lip.R, design.lip.L);
      var fill = ls.shape === 'gradient' ? 'url(#' + id + 'g)' : design.lipColor;
      var op = ls.shape === 'natural' ? 0.55 : ls.shape === 'glossy' ? 0.82 : ls.shape === 'gradient' ? 1 : 0.72;
      out += '<g class="ov-lip" style="mix-blend-mode:multiply" opacity="' + op + '" filter="url(#' + id + 'l)"><path d="' + lp.upper + '" fill="' + fill + '"/><path d="' + lp.lower + '" fill="' + fill + '"/></g>';
      if (ls.shape === 'glossy' || ls.shape === 'full') {
        out += '<ellipse cx="' + f(lp.cx) + '" cy="' + f(lp.mid + (lp.lowY - lp.mid) * 0.45) + '" rx="' + f(lp.W * 0.14) + '" ry="' + f((lp.lowY - lp.mid) * 0.16) + '" fill="#fff" opacity=".28" filter="url(#' + id + 'l)"/>';
      }
      if (opt.outlineSide) {
        var c = opt.outlineSide === 'R' ? lp.R : lp.L;
        out += '<circle class="ov-outline" cx="' + f(c.x) + '" cy="' + f(c.y) + '" r="12" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/>';
      }
    }
    return out;
  }
  function hairs(g, color) {
    var s = '', sp = g.spine, rnd = 17;
    function r() { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; }
    for (var i = 1; i < sp.length - 1; i++) {
      for (var j = 0; j < 2; j++) {
        var q = sp[i], w = q[2], k = i / sp.length;
        var tilt = 0.25 + k * 0.7 + (r() - 0.5) * 0.3; // 앞머리는 서고 꼬리로 갈수록 눕는 결
        var off = (r() - 0.5) * 0.5, len = 0.55 + r() * 0.4;
        var bx = q[0] + q[5] * w * off * 0.6, by = q[1] + q[6] * w * off * 0.6;
        var x1 = bx - q[3] * w * 0.38, y1 = by - q[4] * w * 0.38;
        var x2 = x1 + (q[3] * 0.85 + q[5] * tilt) * w * len, y2 = y1 + (q[4] * 0.85 + q[6] * tilt) * w * len;
        s += 'M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2);
      }
    }
    return '<path d="' + s + '" stroke="' + color + '" stroke-width="1.3" opacity=".4" fill="none" stroke-linecap="round"/>';
  }
  function findStyle(styles, id) { if (!id) return null; for (var i = 0; i < styles.length; i++) if (styles[i].id === id) return styles[i]; return null; }

  // 타일 아이콘(76×76): 한 쪽 눈썹 또는 입술
  function styleIcon(style, color) {
    color = color || 'currentColor';
    if (!style) return '';
    if (style.part === 'brow') {
      var g = browPoly({ h: [66, 44], t: [8, 45] }, style.shape, style);
      return '<svg viewBox="0 0 76 76" aria-hidden="true" focusable="false"><path d="' + polyD(g.pts) + '" fill="' + color + '"/></svg>';
    }
    var lp = lipPaths({ cR: [14, 40], cL: [62, 40], ut: [38, 30], m: [38, 40], lb: [38, 52] }, style.shape, style, style);
    var op = style.shape === 'natural' ? 0.55 : style.shape === 'gradient' ? 0.75 : 1;
    var inner = style.shape === 'gradient' ? '<ellipse cx="38" cy="40" rx="10" ry="5" fill="' + color + '"/>' : '';
    return '<svg viewBox="0 0 76 76" aria-hidden="true" focusable="false"><g fill="' + color + '" opacity="' + op + '"><path d="' + lp.upper + '"/><path d="' + lp.lower + '"/></g>' +
      (style.shape === 'gradient' ? '<g fill="none" stroke="' + color + '" stroke-width="1.4"><path d="' + lp.upper + '"/><path d="' + lp.lower + '"/></g>' + inner : '') + '</svg>';
  }

  // ---------- 분석·계산 ----------
  function mmPerPx(lm) { return MM_IPD / Math.hypot(lm.eyeL[0] - lm.eyeR[0], lm.eyeL[1] - lm.eyeR[1]); }
  function analyze(photoKey) {
    var lm = PHOTOS[photoKey].lm, k = mmPerPx(lm);
    var browY = (lm.brR.h[1] + lm.brL.h[1]) / 2;
    var a = browY - lm.hair, b = lm.nose - browY, c = lm.chin - lm.nose, sum = a + b + c;
    var p1 = Math.round(a / sum * 100), p2 = Math.round(b / sum * 100), p3 = 100 - p1 - p2;
    var fw = lm.faceL - lm.faceR, fh = lm.chin - lm.hair;
    var upper = lm.lip.m[1] - lm.lip.ut[1], lower = lm.lip.lb[1] - lm.lip.m[1];
    var lenR = Math.hypot(lm.brR.t[0] - lm.brR.h[0], lm.brR.t[1] - lm.brR.h[1]) * k;
    var lenL = Math.hypot(lm.brL.t[0] - lm.brL.h[0], lm.brL.t[1] - lm.brL.h[1]) * k;
    return {
      thirds: [p1, p2, p3], aspect: fh / fw,
      peakDiff: Math.abs(lm.brR.p[1] - lm.brL.p[1]) * k,
      peakHigher: lm.brR.p[1] < lm.brL.p[1] ? '오른쪽' : '왼쪽',
      headGap: (lm.brL.h[0] - lm.brR.h[0]) * k,
      browLen: [lenR, lenL],
      lipRatio: lower / upper, mouthW: (lm.lip.cL[0] - lm.lip.cR[0]) * k,
      cornerDiff: Math.abs(lm.lip.cR[1] - lm.lip.cL[1]) * k,
      eyeGap: Math.hypot(lm.eyeL[0] - lm.eyeR[0], lm.eyeL[1] - lm.eyeR[1]) * k,
      tilt: Math.atan2(lm.eyeL[1] - lm.eyeR[1], lm.eyeL[0] - lm.eyeR[0]) * 180 / Math.PI
    };
  }
  // 시술 가이드 계산: 고객 기준 좌우(R/L). base: 'R'|'avg'|'L'
  function symmetry(photoKey, base) {
    var lm = PHOTOS[photoKey].lm, k = mmPerPx(lm), cx = lm.cx, eyeY = (lm.eyeR[1] + lm.eyeL[1]) / 2; // 높이 기준 = 두 동공을 잇는 수평선
    function row(key, label, kind, vR, vL, tol) {
      vR = Math.round(vR * 10) / 10; vL = Math.round(vL * 10) / 10; // 화면 표시값(0.1mm)으로 계산해 표의 숫자끼리 맞게
      var target = base === 'R' ? vR : base === 'L' ? vL : (vR + vL) / 2;
      var dR = target - vR, dL = target - vL, diff = Math.round(Math.abs(vR - vL) * 10) / 10;
      return { key: key, label: label, kind: kind, R: vR, L: vL, diff: diff, ok: diff <= tol, tol: tol, adjR: dR, adjL: dL };
    }
    // 높이는 '위로 갈수록 +' (사진 y는 아래로 증가하므로 부호 반전)
    var rows = [
      row('peak', '눈썹 산 높이', 'height', (eyeY - lm.brR.p[1]) * k, (eyeY - lm.brL.p[1]) * k, 1.0),
      row('tail', '꼬리 끝 높이', 'height', (eyeY - lm.brR.t[1]) * k, (eyeY - lm.brL.t[1]) * k, 1.0),
      row('headh', '앞머리 높이', 'height', (eyeY - lm.brR.h[1]) * k, (eyeY - lm.brL.h[1]) * k, 1.0),
      row('head', '앞머리–중심선 거리', 'sym', (cx - lm.brR.h[0]) * k, (lm.brL.h[0] - cx) * k, 1.0),
      row('len', '눈썹 길이', 'sym', Math.hypot(lm.brR.t[0] - lm.brR.h[0], lm.brR.t[1] - lm.brR.h[1]) * k, Math.hypot(lm.brL.t[0] - lm.brL.h[0], lm.brL.t[1] - lm.brL.h[1]) * k, 1.5)
    ];
    function half(v) { return String(Math.round(v / 2 * 100) / 100); }
    var pk = rows[0], higher = pk.R > pk.L ? '오른쪽' : '왼쪽';
    var summary;
    if (pk.ok) summary = '눈썹 산 높이 차가 ' + pk.diff.toFixed(1) + 'mm로 기준(1.0mm) 이내입니다.';
    else if (base === 'avg') summary = higher + ' 눈썹 산이 ' + pk.diff.toFixed(1) + 'mm 높습니다 → 평균 기준으로 ' + higher + ' ' + half(pk.diff) + 'mm 낮추고 ' + (higher === '오른쪽' ? '왼쪽' : '오른쪽') + ' ' + half(pk.diff) + 'mm 올리세요.';
    else {
      var keep = base === 'R' ? '오른쪽' : '왼쪽', move = base === 'R' ? '왼쪽' : '오른쪽';
      var dir = (base === 'R' ? pk.adjL : pk.adjR) > 0 ? '올리세요' : '낮추세요';
      summary = higher + ' 눈썹 산이 ' + pk.diff.toFixed(1) + 'mm 높습니다 → ' + keep + ' 기준으로 ' + move + ' 산을 ' + pk.diff.toFixed(1) + 'mm ' + dir + '.';
    }
    return { rows: rows, summary: summary, mmPerPx: k };
  }

  root.DF = {
    KEY: KEY, MM_IPD: MM_IPD, PHOTOS: PHOTOS, BROW_COLORS: BROW_COLORS, LIP_COLORS: LIP_COLORS, BROW_SHAPES: BROW_SHAPES, LIP_SHAPES: LIP_SHAPES,
    Store: Store, defaultConsult: defaultConsult, browPoly: browPoly, lipPaths: lipPaths, polyD: polyD, overlaySVG: overlaySVG,
    styleIcon: styleIcon, findStyle: findStyle, analyze: analyze, symmetry: symmetry, SHAPES: SHAPES,
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    now: function () { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); },
    today: function () { return '2026-12-07'; }
  };
})(window);
