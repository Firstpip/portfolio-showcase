/* 렌트온 — 시연용 샘플 데이터(웹 ERP·현장 앱 공유).
 * 모든 합계·건수·지표는 아래 한 벌의 기록에서 계산한다. 처음 열 때 규칙으로 만들어 localStorage에 저장하고, 이후에는 저장된 기록만 읽고 쓴다. */
(function (root) {
  'use strict';
  var KEY = 'renton-demo-v1';
  var TODAY = '2026-12-30', NOW_TIME = '14:20';

  // ---------- 공통 도우미 ----------
  function r100(x) { return Math.round(x / 100) * 100; }
  function r1000(x) { return Math.round(x / 1000) * 1000; }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function addDays(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function diffDays(a, b) { return Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 86400000); }
  function addMonths(d, n) { var y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1) + d.slice(7); }
  function ym(d) { return d.slice(0, 7); }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function dow(d) { return DOW[new Date(d + 'T00:00:00Z').getUTCDay()]; }
  function num(n) { return (Math.round(n) || 0).toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function md(d) { return d.slice(0, 10) + ' (' + dow(d) + ')'; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- 기준 정보 ----------
  var BRANCHES = [
    { id: 'HQ', name: '서울본사', short: '본사' }, { id: 'GN', name: '경기남부지점', short: '경기남부' },
    { id: 'DJ', name: '대전지점', short: '대전' }, { id: 'BS', name: '부산지점', short: '부산' }];
  var USERS = [
    { id: 'u01', name: '정민호', role: 'admin', branch: 'HQ', img: 'avatar-admin', login: 'mh.jung' },
    { id: 'u02', name: '한소영', role: 'sales', branch: 'HQ', img: 'avatar-sales', login: 'sy.han' },
    { id: 'u03', name: '오재석', role: 'sales', branch: 'GN', img: null, login: 'js.oh' },
    { id: 'u04', name: '문지혜', role: 'accounting', branch: 'HQ', img: 'avatar-accounting', login: 'jh.moon' },
    { id: 'u05', name: '배상훈', role: 'logistics', branch: 'HQ', img: 'avatar-logistics', login: 'sh.bae' },
    { id: 'u06', name: '윤가람', role: 'branch', branch: 'DJ', img: 'avatar-branch', login: 'gr.yoon' },
    { id: 'u07', name: '김태윤', role: 'driver', branch: 'HQ', img: 'avatar-driver', login: 'ty.kim' },
    { id: 'u08', name: '이준혁', role: 'driver', branch: 'GN', img: null, login: 'jh.lee' },
    { id: 'u09', name: '최동민', role: 'driver', branch: 'DJ', img: null, login: 'dm.choi' },
    { id: 'u10', name: '박성우', role: 'tech', branch: 'HQ', img: null, login: 'sw.park' },
    { id: 'u11', name: '강현우', role: 'driver', branch: 'BS', img: null, login: 'hw.kang' }];
  var ROLE_NAME = { admin: '관리자', sales: '영업', logistics: '물류', accounting: '회계', branch: '지점', driver: '배송기사', tech: '설치·수리기사' };
  var VEHICLES = [
    { id: 'V1', name: '1톤 탑차', plate: '81가 2041', branch: 'HQ' }, { id: 'V2', name: '2.5톤 윙바디', plate: '82나 7713', branch: 'HQ' },
    { id: 'V3', name: '1톤 탑차', plate: '85다 3308', branch: 'GN' }, { id: 'V4', name: '1톤 카고', plate: '86라 1192', branch: 'DJ' },
    { id: 'V5', name: '1톤 탑차', plate: '88마 5520', branch: 'BS' }];

  // 분류: 대·중·소
  var CATS = [
    ['사무가구', '책상류', '일반 책상'], ['사무가구', '책상류', '회의 테이블'], ['사무가구', '의자류', '메시 의자'], ['사무가구', '의자류', '고급 의자'],
    ['사무가구', '칸막이·수납', '파티션'], ['사무가구', '칸막이·수납', '캐비닛'], ['OA기기', '복합기·프린터', '복합기'], ['OA기기', '복합기·프린터', '프린터'],
    ['OA기기', '문서 처리', '세단기'], ['냉난방기', '스탠드형', '스탠드 냉난방기'], ['냉난방기', '벽걸이형', '벽걸이 냉난방기'],
    ['전자기기', '컴퓨터', '노트북'], ['전자기기', '컴퓨터', '모니터'], ['전자기기', '영상', '프로젝터']];

  // 모델: 단가 = 기준 단위당 값 × 규격(원, 100원 반올림). [코드, 이름, 분류(소), 규격 글자, 규격 값, 단위당 값, 더하는 값, 포장 단위, 이미지]
  var MODEL_RULES = [
    ['DK-1200', '일반 책상 1200', '일반 책상', '폭 1,200mm', 120, 90, 0, 1, 'product-desk'],
    ['DK-1400', '일반 책상 1400', '일반 책상', '폭 1,400mm', 140, 90, 0, 1, 'product-desk'],
    ['DK-1600', '일반 책상 1600', '일반 책상', '폭 1,600mm', 160, 90, 0, 1, 'product-desk'],
    ['DK-1800', '일반 책상 1800', '일반 책상', '폭 1,800mm', 180, 90, 0, 1, 'product-desk'],
    ['CH-MSH-02', '메시 의자 표준형', '메시 의자', '표준 등급', 1, 9800, 0, 2, 'product-chair-mesh'],
    ['CH-MSH-05', '메시 의자 고급형', '고급 의자', '고급 등급', 1, 14500, 0, 2, 'product-chair-premium'],
    ['PT-1200', '데스크 파티션 1200', '파티션', '높이 1,200mm', 120, 40, 0, 4, 'product-partition'],
    ['PT-1500', '데스크 파티션 1500', '파티션', '높이 1,500mm', 150, 40, 0, 4, 'product-partition'],
    ['TB-1800', '회의 테이블 1800', '회의 테이블', '폭 1,800mm', 180, 110, 0, 1, 'product-meeting-table'],
    ['TB-2400', '회의 테이블 2400', '회의 테이블', '폭 2,400mm', 240, 110, 0, 1, 'product-meeting-table'],
    ['CB-3D', '철제 캐비닛 3단', '캐비닛', '3단', 3, 3200, 0, 1, 'product-cabinet'],
    ['CB-4D', '철제 캐비닛 4단', '캐비닛', '4단', 4, 3200, 0, 1, 'product-cabinet'],
    ['MF-A3C-25', 'A3 컬러 복합기 25매', '복합기', '분당 25매', 25, 2400, 0, 1, 'product-mfp'],
    ['MF-A3C-35', 'A3 컬러 복합기 35매', '복합기', '분당 35매', 35, 2400, 0, 1, 'product-mfp'],
    ['MF-A3C-45', 'A3 컬러 복합기 45매', '복합기', '분당 45매', 45, 2400, 0, 1, 'product-mfp'],
    ['PR-A4-40', 'A4 레이저 프린터 40매', '프린터', '분당 40매', 40, 900, 0, 1, 'product-printer'],
    ['SD-20', '문서 세단기 20매', '세단기', '1회 20매', 20, 600, 0, 1, 'product-shredder'],
    ['AC-ST-15', '스탠드 냉난방기 15평', '스탠드 냉난방기', '15평형', 15, 4200, 15000, 1, 'product-ac-stand'],
    ['AC-ST-23', '스탠드 냉난방기 23평', '스탠드 냉난방기', '23평형', 23, 4200, 15000, 1, 'product-ac-stand'],
    ['AC-ST-30', '스탠드 냉난방기 30평', '스탠드 냉난방기', '30평형', 30, 4200, 15000, 1, 'product-ac-stand'],
    ['AC-WL-06', '벽걸이 냉난방기 6평', '벽걸이 냉난방기', '6평형', 6, 4800, 8000, 1, 'product-ac-wall'],
    ['AC-WL-09', '벽걸이 냉난방기 9평', '벽걸이 냉난방기', '9평형', 9, 4800, 8000, 1, 'product-ac-wall'],
    ['NB-14', '업무용 노트북 14형', '노트북', '14인치', 14, 3000, 0, 1, 'product-laptop'],
    ['NB-16', '업무용 노트북 16형', '노트북', '16인치', 16, 3000, 0, 1, 'product-laptop'],
    ['MN-27', '모니터 27형', '모니터', '27인치', 27, 700, 0, 2, 'product-monitor'],
    ['MN-32', '모니터 32형', '모니터', '32인치', 32, 700, 0, 2, 'product-monitor'],
    ['PJ-5000', '업무용 프로젝터 5000안시', '프로젝터', '5,000안시', 50, 1100, 0, 1, 'product-projector']];
  // 중고(-U)·감가(-D): 신품 × 0.8 / × 0.65
  var GRADE_RULES = [['CH-MSH-02-U', 'CH-MSH-02', 'U'], ['DK-1400-U', 'DK-1400', 'U'], ['MF-A3C-35-U', 'MF-A3C-35', 'U'], ['AC-ST-23-D', 'AC-ST-23', 'D']];
  // 단가표 3판: 적용일별 기준 단위당 값 배율
  var PRICE_TABLES = [{ date: '2026-01-01', k: 0.95, note: '연간 단가 확정' }, { date: '2026-07-01', k: 0.98, note: '하반기 단가 조정' }, { date: '2026-12-01', k: 1, note: '2027년 대비 단가 조정' }];
  // 설치 단가(1회 부대비용)
  var INSTALL_FEE = { '사무가구': 3000, 'OA기기': 30000, '냉난방기': 150000, '전자기기': 0 };

  function catOf(small) { for (var i = 0; i < CATS.length; i++) if (CATS[i][2] === small) return CATS[i]; return null; }
  function buildModels() {
    var list = [];
    MODEL_RULES.forEach(function (r) {
      var rent = r100(r[4] * r[5] + r[6]);
      var lump = r1000(rent * 24 * 0.9);
      list.push({ code: r[0], name: r[1], cat: catOf(r[2]), spec: r[3], specVal: r[4], unitVal: r[5], add: r[6], pack: r[7], img: r[8], grade: 'N', base: r[0], rent: rent, lump: lump, cost: r1000(lump * 0.6) });
    });
    GRADE_RULES.forEach(function (g) {
      var b = list.filter(function (m) { return m.code === g[1]; })[0];
      var f = g[2] === 'U' ? 0.8 : 0.65;
      var rent = r100(b.rent * f), lump = r1000(rent * 24 * 0.9);
      list.push({ code: g[0], name: b.name + (g[2] === 'U' ? ' (중고)' : ' (감가)'), cat: b.cat, spec: b.spec, specVal: b.specVal, unitVal: b.unitVal, add: b.add, pack: b.pack, img: b.img, grade: g[2], base: b.code, rent: rent, lump: lump, cost: r1000(lump * 0.6) });
    });
    return list;
  }
  function tablePrice(model, k) { return model.grade === 'N' ? r100((model.specVal * model.unitVal + model.add) * k) : r100(r100((model.specVal * model.unitVal + model.add) * k) * (model.grade === 'U' ? 0.8 : 0.65)); }
  function tableFor(date) { var t = PRICE_TABLES[0]; PRICE_TABLES.forEach(function (p) { if (p.date <= date) t = p; }); return t; }

  // ---------- 고객·구매처·현장 ----------
  var CUSTOMERS = [
    ['C-0001', '(주)한결물산', '과세', 'HQ', 'u02', '214-86-31207', '서울 중구 세종대로 136'],
    ['C-0002', '대성엔지니어링(주)', '과세', 'GN', 'u03', '124-81-55902', '경기 수원시 영통구 광교중앙로 170'],
    ['C-0003', '(주)푸른숲에듀', '면세', 'HQ', 'u02', '105-87-20418', '서울 마포구 월드컵북로 21'],
    ['C-0004', '(주)브릿지랩', '과세', 'HQ', 'u02', '461-88-01733', '서울 성동구 성수이로 113'],
    ['C-0005', '동광산업(주)', '과세', 'BS', 'u02', '602-81-44890', '부산 강서구 녹산산단321로 24'],
    ['C-0006', '(주)새솔디자인', '과세', 'GN', 'u03', '144-86-70215', '경기 성남시 분당구 대왕판교로 660'],
    ['C-0007', '(주)누리소프트', '과세', 'HQ', 'u02', '220-88-13906', '서울 강남구 테헤란로 152'],
    ['C-0008', '한빛병원 의료재단', '면세', 'DJ', 'u06', '305-82-61147', '대전 서구 둔산로 100'],
    ['C-0009', '(주)오름물류', '과세', 'GN', 'u03', '125-86-38821', '경기 평택시 포승읍 평택항로 268'],
    ['C-0010', '(주)제이앤케이무역', '영세', 'BS', 'u02', '617-86-09934', '부산 중구 중앙대로 70'],
    ['C-0011', '(주)하늘정밀', '과세', 'DJ', 'u06', '314-81-27750', '대전 유성구 테크노2로 187'],
    ['C-0012', '세림회계법인', '과세', 'DJ', 'u06', '305-86-50412', '대전 서구 한밭대로 713'],
    ['C-0013', '(주)다온건축', '과세', 'HQ', 'u02', '201-86-77341', '서울 중구 을지로 100'],
    ['C-0014', '(주)마루커머스', '과세', 'HQ', 'u02', '113-86-92054', '서울 구로구 디지털로 300'],
    ['C-0015', '(주)서해에너지', '과세', 'BS', 'u02', '610-81-33468', '울산 남구 삼산로 274'],
    ['C-0016', '(주)이음파트너스', '과세', 'GN', 'u03', '129-86-61083', '경기 성남시 분당구 황새울로 360'],
    ['C-0017', '(주)솔빛바이오', '과세', 'DJ', 'u06', '314-86-48106', '대전 유성구 대덕대로 512'],
    ['C-0018', '(주)가온미디어', '과세', 'HQ', 'u02', '105-86-83317', '서울 마포구 월드컵북로 400']];
  var VENDORS = [
    ['V-01', '(주)대명오피스퍼니처', '책상·의자·회의 테이블', '031-765-2210', '경기 광주시 오포로 412'],
    ['V-02', '한성OA시스템(주)', '복합기·프린터·세단기', '02-2068-4471', '서울 영등포구 선유로 70'],
    ['V-03', '(주)코아공조', '스탠드·벽걸이 냉난방기', '031-8041-3905', '경기 화성시 동탄산단8길 15'],
    ['V-04', '(주)태성디지털', '노트북·모니터·프로젝터', '02-3281-6604', '서울 금천구 가산디지털1로 145'],
    ['V-05', '우진스틸(주)', '캐비닛·파티션·부자재', '042-933-1180', '대전 대덕구 신일동로 61'],
    ['V-06', '(주)한라차량서비스', '차량 임차·유류·정비', '02-6952-0318', '서울 강서구 공항대로 247'],
    ['V-07', '(주)한울로지스', '물류 창고 임대·관리', '031-334-5120', '경기 용인시 처인구 백옥대로 1180'],
    ['V-08', '(주)바른설치', '배송·설치 인력 도급', '02-2617-4480', '서울 구로구 경인로 662']];
  // 현장: [코드, 이름, 주소, 고객, 지점]
  var SITES = [
    ['ST-2601-003', '한결물산 본사 이전', '서울 중구 세종대로 136 8층', 'C-0001', 'HQ'],
    ['ST-2602-006', '대성엔지니어링 광교 사옥', '경기 수원시 영통구 광교중앙로 170 5층', 'C-0002', 'GN'],
    ['ST-2603-005', '푸른숲에듀 강의실 증설', '서울 마포구 월드컵북로 21 3층', 'C-0003', 'HQ'],
    ['ST-2604-009', '동광산업 녹산 사무동', '부산 강서구 녹산산단321로 24 본관 2층', 'C-0005', 'BS'],
    ['ST-2605-004', '한빛병원 원무과 개편', '대전 서구 둔산로 100 1층', 'C-0008', 'DJ'],
    ['ST-2606-008', '오름물류 평택센터 사무실', '경기 평택시 포승읍 평택항로 268 관리동', 'C-0009', 'GN'],
    ['ST-2607-007', '브릿지랩 성수 오피스', '서울 성동구 성수이로 113 4층', 'C-0004', 'HQ'],
    ['ST-2608-010', '하늘정밀 연구동', '대전 유성구 테크노2로 187 연구동 2층', 'C-0011', 'DJ'],
    ['ST-2609-004', '마루커머스 구로 고객센터', '서울 구로구 디지털로 300 11층', 'C-0014', 'HQ'],
    ['ST-2611-016', '다온건축 을지로 설계실', '서울 중구 을지로 100 B동 7~9층', 'C-0013', 'HQ'],
    ['ST-2610-005', '새솔디자인 판교 스튜디오', '경기 성남시 분당구 대왕판교로 660 2층', 'C-0006', 'GN'],
    ['ST-2610-011', '서해에너지 울산 사무소', '울산 남구 삼산로 274 6층', 'C-0015', 'BS'],
    ['ST-2611-006', '이음파트너스 서현 사무실', '경기 성남시 분당구 황새울로 360 7층', 'C-0016', 'GN'],
    ['ST-2611-012', '솔빛바이오 대덕 사무동', '대전 유성구 대덕대로 512 B동', 'C-0017', 'DJ'],
    ['ST-2612-024', '가온미디어 상암 편집실', '서울 마포구 월드컵북로 400 10층', 'C-0018', 'HQ'],
    ['ST-2612-027', '세림회계법인 대전 확장', '대전 서구 한밭대로 713 12층', 'C-0012', 'DJ'],
    ['ST-2612-031', '누리소프트 판교 2층 이전', '경기 성남시 분당구 판교역로 235 2층', 'C-0007', 'HQ'],
    ['ST-2612-029', '제이앤케이무역 부산 신사옥', '부산 중구 중앙대로 70 15층', 'C-0010', 'BS'],
    ['ST-2612-033', '한결물산 이천 물류센터 사무동', '경기 이천시 마장면 서이천로 578', 'C-0001', 'HQ'],
    ['ST-2611-014', '대성엔지니어링 동탄 현장사무소', '경기 화성시 동탄대로 181', 'C-0002', 'GN'],
    ['ST-2612-030', '다온건축 세종 현장사무소', '세종 한누리대로 2130', 'C-0013', 'DJ'],
    ['ST-2611-013', '동광산업 미음 2공장 사무실', '부산 강서구 미음산단로 45', 'C-0005', 'BS'],
    ['ST-2612-032', '하늘정밀 오송 시험실', '충북 청주시 흥덕구 오송생명로 123', 'C-0011', 'DJ'],
    ['ST-2612-034', '마루커머스 가산 물류 사무실', '서울 금천구 가산디지털2로 98', 'C-0014', 'HQ']];

  // 계약: [코드, 현장, 계약일, 첫 출고일, 기간(개월), 청구일, DC, 결제(rent|lump), 현재 품목[[모델,수량]], 분할 출고(true면 가구/그 밖 두 번)]
  var CONTRACTS = [
    ['CT-2601-002', 'ST-2601-003', '2026-01-12', '2026-01-26', 36, 10, 0.05, 'rent', [['DK-1600', 30], ['CH-MSH-02', 24], ['PT-1500', 20], ['CB-4D', 6], ['MF-A3C-45', 2]], true],
    ['CT-2602-004', 'ST-2602-006', '2026-02-09', '2026-02-23', 36, 15, 0.03, 'rent', [['DK-1400', 20], ['CH-MSH-02', 16], ['PT-1200', 16], ['AC-ST-23', 2]], true],
    ['CT-2603-003', 'ST-2603-005', '2026-03-03', '2026-03-16', 24, 5, 0, 'rent', [['TB-1800', 4], ['CH-MSH-02', 12], ['PJ-5000', 3], ['NB-14', 10]], false],
    ['CT-2604-006', 'ST-2604-009', '2026-04-06', '2026-04-20', 36, 20, 0.05, 'rent', [['DK-1400', 12], ['CH-MSH-02', 12], ['AC-ST-30', 2], ['MF-A3C-35', 1]], false],
    ['CT-2605-002', 'ST-2605-004', '2026-05-11', '2026-05-26', 24, 10, 0, 'rent', [['DK-1200', 12], ['CH-MSH-02', 12], ['CB-3D', 6], ['PR-A4-40', 4], ['SD-20', 2]], false],
    ['CT-2606-005', 'ST-2606-008', '2026-06-08', '2026-06-22', 36, 25, 0.03, 'rent', [['DK-1400', 10], ['CH-MSH-02', 12], ['AC-WL-09', 3], ['MN-27', 10]], false],
    ['CT-2607-003', 'ST-2607-007', '2026-07-06', '2026-07-20', 24, 15, 0.05, 'rent', [['DK-1800', 12], ['CH-MSH-05', 12], ['MN-32', 12], ['NB-16', 12]], false],
    ['CT-2608-004', 'ST-2608-010', '2026-08-10', '2026-08-24', 0, 5, 0, 'lump', [['DK-1600', 8], ['CH-MSH-05', 8], ['AC-ST-15', 2], ['MF-A3C-25', 1]], false],
    ['CT-2609-002', 'ST-2609-004', '2026-09-07', '2026-09-21', 12, 10, 0.08, 'rent', [['DK-1200', 24], ['CH-MSH-02', 20], ['PT-1200', 24], ['NB-14', 23], ['MN-27', 24]], true],
    ['CT-2612-007', 'ST-2611-016', '2026-12-01', '2026-12-03', 36, 25, 0, 'rent', [['DK-1800', 36], ['CH-MSH-05', 36], ['TB-2400', 2], ['MF-A3C-45', 3], ['AC-ST-23', 3], ['CB-4D', 6]], 'floor3'],
    ['CT-2610-003', 'ST-2610-005', '2026-10-05', '2026-10-19', 24, 20, 0, 'rent', [['TB-2400', 2], ['CH-MSH-05', 16], ['DK-1800', 8], ['MN-32', 8]], false],
    ['CT-2610-008', 'ST-2610-011', '2026-10-19', '2026-11-02', 36, 10, 0.03, 'rent', [['DK-1400', 14], ['CH-MSH-02', 12], ['AC-ST-23', 3], ['MF-A3C-35', 1]], true],
    ['CT-2611-004', 'ST-2611-006', '2026-11-09', '2026-11-23', 24, 15, 0.05, 'rent', [['DK-1400', 8], ['CH-MSH-02', 8], ['PT-1200', 8], ['AC-WL-06', 2]], false],
    ['CT-2611-009', 'ST-2611-012', '2026-11-23', '2026-12-07', 36, 5, 0, 'rent', [['DK-1600', 6], ['CH-MSH-02', 6], ['CB-4D', 4], ['AC-ST-15', 1], ['NB-16', 6]], false],
    ['CT-2612-016', 'ST-2612-024', '2026-12-18', '2026-12-31', 24, 15, 0.03, 'rent', [['DK-1800', 6], ['CH-MSH-05', 6], ['MN-32', 12]], false],
    ['CT-2612-018', 'ST-2612-027', '2026-12-16', '2026-12-29', 36, 10, 0, 'rent', [['DK-1400', 10], ['CH-MSH-02', 10], ['CB-3D', 4]], false]];
  // 계약이 없는 현장의 견적: [현장, 견적일, 상태, 기간, DC, 공간별 품목[[공간,모델,수량]], 예약 여부]
  var OPEN_QUOTES = [
    ['ST-2612-031', '2026-12-02', 'sent', 36, 0.05, [['업무공간', 'DK-1400', 24], ['업무공간', 'CH-MSH-02', 24], ['업무공간', 'PT-1200', 24], ['회의실', 'TB-2400', 2], ['회의실', 'CH-MSH-02', 12], ['공용', 'MF-A3C-35', 2], ['공용', 'AC-ST-23', 2]], false],
    ['ST-2612-029', '2026-12-09', 'sent', 24, 0.03, [['사무실', 'DK-1600', 12], ['사무실', 'CH-MSH-02', 12], ['사무실', 'CB-3D', 4], ['회의실', 'TB-1800', 1]], true],
    ['ST-2612-033', '2026-12-28', 'draft', 24, 0, [['사무동', 'DK-1200', 6], ['사무동', 'CH-MSH-02', 6], ['사무동', 'AC-WL-09', 1]], false],
    ['ST-2611-014', '2026-11-25', 'sent', 12, 0.03, [['현장사무실', 'DK-1400', 8], ['현장사무실', 'CH-MSH-02', 8], ['현장사무실', 'MF-A3C-25', 1], ['현장사무실', 'AC-ST-15', 1]], false],
    ['ST-2612-030', '2026-12-14', 'sent', 18, 0, [['설계실', 'DK-1800', 6], ['설계실', 'CH-MSH-05', 6], ['설계실', 'MN-32', 12], ['회의실', 'TB-1800', 1]], false],
    ['ST-2611-013', '2026-11-30', 'draft', 24, 0, [['사무실', 'DK-1200', 10], ['사무실', 'CH-MSH-02', 10], ['사무실', 'AC-WL-06', 2]], false],
    ['ST-2612-032', '2026-12-11', 'sent', 12, 0.05, [['시험실', 'DK-1600', 4], ['시험실', 'CH-MSH-02', 4], ['시험실', 'PR-A4-40', 1]], false],
    ['ST-2612-034', '2026-12-29', 'draft', 24, 0, [['사무실', 'DK-1400', 12], ['사무실', 'CH-MSH-02', 12], ['사무실', 'MN-27', 12]], false]];

  // ---------- 생성 ----------
  function generate() {
    var rnd = mulberry32(160354);
    var models = buildModels();
    var M = {}; models.forEach(function (m) { M[m.code] = m; });
    function priceAt(code, date) { return tablePrice(M[code], tableFor(date).k); }
    var customers = CUSTOMERS.map(function (c) { return { code: c[0], name: c[1], tax: c[2], branch: c[3], owner: c[4], bizNo: c[5], addr: c[6], phone: '02-' + (3000 + parseInt(c[0].slice(2), 10) * 137) + '-' + pad((parseInt(c[0].slice(2), 10) * 2711) % 10000, 4), created: '2025-' + pad(1 + parseInt(c[0].slice(2), 10) % 12) + '-' + pad(3 + parseInt(c[0].slice(2), 10)) }; });
    var C = {}; customers.forEach(function (c) { C[c.code] = c; });
    var vendors = VENDORS.map(function (v) { return { code: v[0], name: v[1], items: v[2], phone: v[3], addr: v[4] }; });
    var sites = SITES.map(function (s) { var c = C[s[3]]; return { code: s[0], name: s[1], addr: s[2], customer: s[3], branch: s[4], owner: s[4] === c.branch ? c.owner : (s[4] === 'DJ' ? 'u06' : s[4] === 'GN' ? 'u03' : 'u02'), memo: '' }; });
    var S = {}; sites.forEach(function (s) { S[s.code] = s; });
    // 현장 작업 가능 시간: 특이사항 문구와 방문 시각을 같은 값에서 만든다
    S['ST-2612-027'].lift = ['10:00', '12:00'];
    sites.forEach(function (s) { if (s.lift) s.memo = '12층 화물 엘리베이터 사용 ' + s.lift[0] + '~' + s.lift[1] + '만 가능, 관리실 사전 등록'; });
    function visitTime(site, dflt) { if (!site.lift) return dflt; var h = parseInt(site.lift[0], 10) + 1; return pad(h) + site.lift[0].slice(2); }
    S['ST-2612-031'].memo = '2층 전체 이전, 기존 집기 반출 후 설치';

    var quotes = [], contracts = [], shipments = [], dispatches = [], returns = [], billing = [], invoices = [], audit = [];
    var drivers = { HQ: 'u07', GN: 'u08', DJ: 'u09', BS: 'u11' };
    var vehicleOf = { HQ: 'V1', GN: 'V3', DJ: 'V4', BS: 'V5' };
    var spaceOf = function (code) { var c = M[code].cat; return c[0] === '사무가구' ? (c[2] === '회의 테이블' ? '회의실' : '업무공간') : '공용'; };

    // 계약과 그 견적
    var revCount = { 'CT-2601-002': 2, 'CT-2604-006': 2, 'CT-2607-003': 2, 'CT-2612-007': 2, 'CT-2611-004': 2 };
    CONTRACTS.forEach(function (r) {
      var site = S[r[1]], cdate = r[2], qdate = addDays(cdate, -(3 + (parseInt(r[0].slice(-3), 10) % 8)));
      var siteFirst = '20' + r[1].slice(3, 5) + '-' + r[1].slice(5, 7) + '-02';   // 현장 등록월(현장코드 연월) 안에서 견적 시작
      var nrev0 = revCount[r[0]] || 1;
      if (qdate < addDays(siteFirst, nrev0 - 1)) qdate = addDays(siteFirst, nrev0 - 1);
      var qbase = 'QT-' + r[1].slice(3);
      var lines = r[8].map(function (l) { return { model: l[0], qty: l[1], price: priceAt(l[0], qdate) }; });
      var nrev = revCount[r[0]] || 1;
      var confirmedRev = r[0] === 'CT-2611-004' ? 1 : nrev;   // 이음파트너스는 설치 뒤 추가 주문(차수 02, 내부확인 대기)
      for (var v = 1; v <= nrev; v++) {
        var qd = v === 1 ? addDays(qdate, -4 * (nrev - 1)) : qdate;
        if (qd < siteFirst) qd = siteFirst;
        if (r[0] === 'CT-2611-004' && v === 2) qd = '2026-12-21';
        var ql = lines.map(function (l) {
          var q = l.qty;
          if (v < confirmedRev && M[l.model].cat[0] === '사무가구') q = Math.max(M[l.model].pack, l.qty - 2 * M[l.model].pack);
          if (r[0] === 'CT-2611-004' && v === 2 && (l.model === 'DK-1400' || l.model === 'CH-MSH-02')) q = l.qty + 4;
          return { space: spaceOf(l.model), model: l.model, qty: q, price: priceAt(l.model, qd) };
        });
        quotes.push({ code: qbase + '-' + pad(v), site: r[1], rev: v, date: qd, status: v === confirmedRev ? 'won' : (v > confirmedRev ? 'change' : 'superseded'), months: r[4] || 0, billDay: r[5], dc: r[6], pay: r[7], lines: ql, extras: [], sentLog: [{ at: qd + ' 17:30', to: C[site.customer].name, by: site.owner }], reserved: true, by: site.owner, memo: '' });
      }
      var start = r[3];
      var end = r[7] === 'lump' ? start : addDays(addMonths(start, r[4]), -1);
      var c = { code: r[0], quote: qbase + '-' + pad(confirmedRev), site: r[1], customer: site.customer, branch: site.branch, owner: site.owner, date: cdate, start: start, end: end, months: r[4], billDay: r[5], dc: r[6], pay: r[7], lines: lines, sign: 'signed', signAt: addDays(cdate, 1), revisions: [], files: [{ name: r[0] + '_계약서_서명본.pdf', at: addDays(cdate, 1) }], split: r[9] };
      if (r[0] === 'CT-2611-004') {
        var q2 = quotes[quotes.length - 1];
        c.revisions.push({ rev: 2, quote: q2.code, date: '2026-12-21', status: 'pending', fromRound: 3, lines: q2.lines.map(function (l) { return { model: l.model, qty: l.qty, price: l.price }; }), by: 'u03', reason: '설치 뒤 추가 인원 4명 — 책상·의자 각 4 추가' });
      }
      contracts.push(c);
    });
    var K = {}; contracts.forEach(function (c) { K[c.code] = c; });

    // 계약이 없는 현장의 견적
    var openRev = { 'ST-2611-014': 2 };
    OPEN_QUOTES.forEach(function (q) {
      var site = S[q[0]], n = openRev[q[0]] || 1;
      for (var v = 1; v <= n; v++) {
        var qd = v === 1 && n > 1 ? addDays(q[1], -7) : q[1];
        quotes.push({ code: 'QT-' + q[0].slice(3) + '-' + pad(v), site: q[0], rev: v, date: qd, status: v < n ? 'superseded' : q[2], months: q[3], billDay: 10, dc: q[4], pay: 'rent', lines: q[5].map(function (l) { return { space: l[0], model: l[1], qty: v < n ? Math.max(M[l[1]].pack, l[2] - 2 * M[l[1]].pack) : l[2], price: priceAt(l[1], qd) }; }), extras: [], sentLog: q[2] === 'draft' && v === n ? [] : [{ at: qd + ' 16:10', to: C[site.customer].name, by: site.owner }], reserved: q[6] && v === n, by: site.owner, memo: '' });
      }
    });
    // 부대비용(설치비) = 설치 단가 × 수량
    quotes.forEach(function (q) {
      var fee = 0; q.lines.forEach(function (l) { fee += INSTALL_FEE[M[l.model].cat[0]] * l.qty; });
      if (fee) q.extras.push({ name: '설치비', amount: fee });
    });

    // 회수 지시
    var RETURNS = [
      ['RT-2609-001', 'CT-2601-002', 'part', '2026-09-15', '10:00', [['PT-1500', 4, 4, 0]], 'done', 'u07'],
      ['RT-2610-002', 'CT-2602-004', 'part', '2026-10-20', '13:00', [['AC-ST-23', 1, 1, 0]], 'done', 'u08'],
      ['RT-2611-003', 'CT-2604-006', 'part', '2026-11-18', '10:30', [['DK-1400', 4, 4, 0], ['CH-MSH-02', 4, 3, 1]], 'done', 'u11'],
      ['RT-2612-004', 'CT-2603-003', 'part', '2027-01-05', '10:00', [['CH-MSH-02', 6, 0, 0]], 'planned', 'u07'],
      ['RT-2612-005', 'CT-2609-002', 'extend', '2027-09-20', '', [], 'planned', null],
      ['RT-2612-006', 'CT-2611-009', 'part', '2026-12-30', '08:50', [['NB-16', 1, 1, 0]], 'done', 'u09'],
      ['RT-2612-007', 'CT-2605-002', 'part', '2026-12-22', '14:00', [['PR-A4-40', 1, 1, 0]], 'done', 'u09'],
      ['RT-2612-008', 'CT-2611-004', 'part', '2026-12-30', '15:00', [['AC-WL-06', 2, 0, 0]], 'planned', 'u08'],
      ['RT-2612-009', 'CT-2605-002', 'part', '2026-12-30', '13:30', [['SD-20', 2, 0, 0]], 'planned', 'u09']];
    RETURNS.forEach(function (r) {
      var c = K[r[1]];
      var o = { code: r[0], contract: r[1], site: c.site, branch: c.branch, kind: r[2], date: r[3], time: r[4], driver: r[7], status: r[6], lines: r[5].map(function (l) { return { model: l[0], qty: l[1], returned: l[2], lost: l[3] }; }), extendMonths: 0, extendAmount: 0, penalty: 0, regDate: addDays(r[3], -7), confirmFile: r[6] === 'done' ? r[0] + '_회수확인서.pdf' : '', prevDriver: drivers[c.branch] };
      if (r[2] === 'extend') { o.extendMonths = 6; o.regDate = '2026-12-17'; }
      returns.push(o);
    });
    // 교체로 회수된 자산은 계약 수량에서 빠지지 않는다(같은 모델로 교체 출고). 그 밖의 완료된 부분 회수는 계약 현재 수량에 이미 반영돼 있다.
    function returnedAfter(contract, model, date) {
      var n = 0; returns.forEach(function (r) { if (r.contract === contract && r.status === 'done' && r.date > date && r.code !== 'RT-2612-006') r.lines.forEach(function (l) { if (l.model === model) n += l.returned + l.lost; }); }); return n;
    }
    function returnedTotal(contract, model) { return returnedAfter(contract, model, '0000-00-00'); }
    // 연장 금액 = 현재 월 렌탈료 × 연장 개월
    function monthly(c, date) { var s = 0; c.lines.forEach(function (l) { s += l.price * (l.qty + (date ? returnedAfter(c.code, l.model, date) : 0)); }); return Math.round(s * (1 - c.dc)); }
    returns.forEach(function (r) { if (r.kind === 'extend') r.extendAmount = monthly(K[r.contract]) * r.extendMonths; });

    // 출고
    var shipList = [];
    contracts.forEach(function (c) {
      var lines = c.lines.map(function (l) { return { model: l.model, qty: l.qty + returnedTotal(c.code, l.model) }; });
      if (c.code === 'CT-2612-018') {
        shipList.push({ contract: c.code, date: '2026-12-29', lines: lines.filter(function (l) { return l.model !== 'CH-MSH-02'; }), code: 'SH-2612-043' });
        shipList.push({ contract: c.code, date: '2026-12-30', lines: lines.filter(function (l) { return l.model === 'CH-MSH-02'; }), code: 'SH-2612-044' });
      } else if (c.split === 'floor3') {
        // 층별 3차 분할 출고(9층 → 8층 → 7층, 주 1회). 나눠지지 않는 품목은 1차에 몰아 둔다
        for (var f = 0; f < 3; f++) shipList.push({ contract: c.code, date: addDays(c.start, 7 * f), batch: f + 1, lines: lines.map(function (l) { var q = l.qty % 3 === 0 ? l.qty / 3 : (f === 0 ? l.qty : 0); return { model: l.model, qty: q }; }).filter(function (l) { return l.qty > 0; }) });
      } else if (c.split) {
        shipList.push({ contract: c.code, date: c.start, lines: lines.filter(function (l) { return M[l.model].cat[0] === '사무가구'; }) });
        shipList.push({ contract: c.code, date: addDays(c.start, 1), lines: lines.filter(function (l) { return M[l.model].cat[0] !== '사무가구'; }) });
      } else shipList.push({ contract: c.code, date: c.start, lines: lines, code: c.code === 'CT-2612-016' ? 'SH-2612-045' : null });
    });
    shipList.push({ contract: 'CT-2611-009', date: '2026-12-30', lines: [{ model: 'NB-16', qty: 1 }], code: 'SH-2612-042', kind: 'swap' });
    shipList.push({ contract: 'CT-2611-004', date: '2027-01-06', lines: [{ model: 'DK-1400', qty: 4 }, { model: 'CH-MSH-02', qty: 4 }], code: 'SH-2701-001', rev: 2 });
    shipList.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var seq = 1;
    shipList.forEach(function (s) {
      if (!s.code) { s.code = 'SH-' + s.date.slice(2, 4) + s.date.slice(5, 7) + '-' + pad(seq, 3); seq += 2; }
      var c = K[s.contract];
      var status = s.date < TODAY || s.code === 'SH-2612-042' ? 'done' : 'planned';
      shipments.push({ code: s.code, contract: s.contract, site: c.site, branch: c.branch, date: s.date, kind: s.kind || 'out', rev: s.rev || 1, batch: s.batch || 0, status: status, lines: s.lines.map(function (l) { return { model: l.model, qty: l.qty, scanned: [] }; }), doneAt: status === 'done' ? s.date + (s.code === 'SH-2612-042' ? ' 09:40' : ' 17:10') : '', modelChanges: [] });
    });
    var SH = {}; shipments.forEach(function (s) { SH[s.code] = s; });

    // 배차(출고마다, SH-2612-045는 고의로 미등록)
    shipments.forEach(function (s) {
      if (s.code === 'SH-2612-045') return;
      // 배차 = 출고 지점 소속 기사·차량, 방문 시각은 현장 작업 가능 시간 안
      var drv = drivers[s.branch], veh = vehicleOf[s.branch], time = visitTime(S[s.site], s.branch === 'HQ' ? '09:30' : '10:00');
      if (s.code === 'SH-2612-042') time = '08:30';
      var items = 0; s.lines.forEach(function (l) { items += l.qty; });
      var res = null;
      if (s.status === 'done') {
        var isAC = s.lines.some(function (l) { return M[l.model].cat[0] === '냉난방기'; });
        var isFurn = s.lines.some(function (l) { return M[l.model].cat[0] === '사무가구'; });
        res = { state: 'installed', at: s.date + ' ' + (s.code === 'SH-2612-042' ? '08:44' : '16:00'), photos: isAC ? ['photo-install-ac'] : isFurn ? ['photo-install-desks'] : [], reason: '', revisit: '', note: '' };
      }
      dispatches.push({ id: 'DP-' + s.code.slice(3), shipment: s.code, driver: drv, vehicle: veh, date: s.date, time: time, regDate: addDays(s.date, s.code === 'SH-2612-042' ? -1 : -2), fee: 30000 + items * 1000, result: res, note: S[s.site].memo });
    });
    // 미설치 기록 1건(재방문일 지정 후 다시 설치된 건): 서해에너지 2차 출고
    var sh12 = shipments.filter(function (s) { return s.contract === 'CT-2610-008' && s.date === '2026-11-03'; })[0];
    if (sh12) { var dd = dispatches.filter(function (d) { return d.shipment === sh12.code; })[0]; dd.history = [{ state: 'notInstalled', at: '2026-11-03 15:20', reason: '전기 공사 미완료', revisit: '2026-11-05' }]; dd.result.at = '2026-11-05 11:00'; }

    // 청구 회차
    function priceOf(c, model) { for (var i = 0; i < c.lines.length; i++) if (c.lines[i].model === model) return c.lines[i].price; return 0; }
    var overdue = { 'CT-2604-006': ['2026-08', '2026-09', '2026-10'], 'CT-2606-005': ['2026-11'], 'CT-2609-002': ['2026-11'] };
    contracts.forEach(function (c) {
      if (c.pay === 'lump') {
        var amt = 0; c.lines.forEach(function (l) { amt += r1000(l.price * 24 * 0.9) * l.qty; });
        amt = Math.round(amt * (1 - c.dc));
        var bd = addDays(c.start, 3);
        billing.push({ code: 'BL-' + c.code + '-01', contract: c.code, round: 1, month: ym(bd), date: bd, amount: amt, status: 'confirmed', kind: 'lump', payments: [{ date: addDays(bd, 14), amount: amt, by: 'u04' }], invoice: null });
        return;
      }
      if (c.split === 'floor3') {
        // 층별 분할 출고 계약: 출고분마다 렌탈을 시작해 출고 7일 뒤 그 출고분 첫 달을 청구(회차 = 출고 차수)
        shipments.filter(function (s) { return s.contract === c.code; }).forEach(function (s) {
          var bd = addDays(s.date, 7), amt = 0; s.lines.forEach(function (l) { amt += priceOf(c, l.model) * l.qty; }); amt = Math.round(amt * (1 - c.dc));
          var conf = s.batch < 3;
          billing.push({ code: 'BL-' + c.code + '-' + pad(s.batch), contract: c.code, round: s.batch, month: ym(bd), date: bd, amount: amt, status: conf ? 'confirmed' : 'open', kind: 'rent', payments: [], invoice: null, confirmedAt: conf ? bd : '', note: s.batch + '차 출고분(' + s.code + ') 첫 달' });
        });
        return;
      }
      if (c.start > '2026-12-07') return;   // 12월 설치 건은 1월부터 청구
      var first = addMonths(ym(c.start) + '-' + pad(c.billDay), 1), round = 1;
      for (var d = first; d <= '2026-12-31'; d = addMonths(d, 1), round++) {
        var confirmed = !(d.slice(0, 7) === '2026-12' && c.billDay >= 20);
        var amt2 = monthly(c, d);
        var pays = [];
        if (confirmed) {
          var od = (overdue[c.code] || []).indexOf(ym(d)) >= 0;
          var due = addDays(d, 25);
          if (!od && due <= TODAY) pays.push({ date: addDays(d, Math.min(10 + (round * 7 + parseInt(c.code.slice(-3), 10)) % 14, diffDays(TODAY, d) - 1)), amount: amt2, by: 'u04' });
        }
        billing.push({ code: 'BL-' + c.code + '-' + pad(round), contract: c.code, round: round, month: ym(d), date: d, amount: amt2, status: confirmed ? 'confirmed' : 'open', kind: 'rent', payments: pays, invoice: null, confirmedAt: confirmed ? d : '' });
      }
    });
    // 미반납 분실 변상금(매출)
    var BLM = {}; billing.forEach(function (b) { BLM[b.code] = b; });

    // 세금계산서
    var invSeq = 1;
    function apprNo(date) { var s = (invSeq * 7919 + 4100000) % 100000000; var t = (invSeq * 2654435761 >>> 0).toString(36).slice(0, 8); invSeq++; return date.replace(/-/g, '') + '-' + pad(s, 8) + '-' + (t + 'a0b1c2d3').slice(0, 8); }
    var SHARES = [['(주)다온건축', 33.3333], ['(주)한누리종합건설', 33.3333], ['(주)미래구조기술', 33.3334]];
    billing.forEach(function (b) {
      if (b.status !== 'confirmed') return;
      var c = K[b.contract];
      if (b.month === '2026-12' && (c.code === 'CT-2602-004' || c.code === 'CT-2607-003')) return;   // 12월 미발행 2건
      var cu = C[c.customer], method = 'normal';
      if (c.code === 'CT-2606-005') method = 'proxy';
      else if (c.code === 'CT-2612-007') method = 'share';
      else if (c.code === 'CT-2609-002') method = 'bulk';
      else if (c.code === 'CT-2601-002' && b.month === '2026-11') method = 'split';
      var inv = { no: apprNo(b.date), billing: [b.code], customer: c.customer, method: method, type: cu.tax === '면세' ? '계산서' : '세금계산서', issueDate: b.date, amount: b.amount, vat: cu.tax === '과세' ? Math.round(b.amount * 0.1) : 0, nts: 'sent', ntsAt: addDays(b.date, 1) + ' 09:00', shares: [], parts: [] };
      if (method === 'share') inv.shares = shareSplit(b.amount, SHARES);
      if (method === 'split') inv.parts = [{ name: '본사 사업장', amount: Math.round(b.amount * 0.6) }, { name: '물류 사업장', amount: b.amount - Math.round(b.amount * 0.6) }];
      if (c.code === 'CT-2611-004' && b.month === '2026-12') { inv.nts = 'failed'; inv.ntsMsg = '사업자번호 확인 필요(휴업 상태 조회)'; }
      if (b.month === '2026-12' && c.code === 'CT-2610-008') { inv.nts = 'sending'; }
      invoices.push(inv); b.invoice = inv.no;
    });

    // ---------- 자산 ----------
    var assets = [], serial = {};
    function newAsset(model, branch, status, extra) {
      serial[model] = (serial[model] || 0) + 1; if (pad(serial[model], 4).indexOf('404') >= 0) serial[model]++;   // '404'가 든 코드는 건너뛴다(오류 화면 문구와 혼동 방지)
      var a = { code: model + '-' + pad(serial[model], 4), model: model, branch: branch, status: status, site: null, ref: null, inDate: '2025-' + pad(1 + (serial[model] * 5) % 12) + '-' + pad(2 + (serial[model] * 3) % 26), hist: [] };
      for (var k in extra) a[k] = extra[k];
      assets.push(a); return a;
    }
    // 렌탈 중·회수예정·판매(일시납) — 계약 현재 수량
    var retPlan = {}, retRef = {}; returns.forEach(function (r) { if (r.status === 'planned' && r.kind !== 'extend') r.lines.forEach(function (l) { retPlan[r.contract + '|' + l.model] = (retPlan[r.contract + '|' + l.model] || 0) + l.qty; retRef[r.contract + '|' + l.model] = r; }); });
    contracts.forEach(function (c) {
      c.lines.forEach(function (l) {
        var shs = shipments.filter(function (s) { return s.contract === c.code && s.status === 'done' && s.kind === 'out' && s.lines.some(function (x) { return x.model === l.model; }); });
        if (!shs.length) return;
        var rp = retPlan[c.code + '|' + l.model] || 0, si = 0, used = 0;
        for (var i = 0; i < l.qty; i++) {
          // 자산은 실제 실려 나간 출고 차수에 배정한다
          while (si < shs.length - 1 && used >= shs[si].lines.filter(function (x) { return x.model === l.model; })[0].qty) { si++; used = 0; }
          var shippedSh = shs[si]; used++;
          var st = c.pay === 'lump' ? 'sold' : (i < rp ? 'retplan' : 'rented');
          var a = newAsset(l.model, c.branch, st, { site: c.site, ref: shippedSh.code });
          a.hist.push([a.inDate, '입고', '구매 입고']); a.hist.push([shippedSh.date, '출고', shippedSh.code + ' · ' + S[c.site].name]);
          if (st === 'retplan') { var rr = retRef[c.code + '|' + l.model]; a.hist.push([rr.regDate, '회수 지시', rr.code + ' · ' + rr.date + ' 회수 예정']); }
          if (st === 'sold') a.hist.push([shippedSh.date, '판매', c.code + ' 일시납 판매']);
        }
      });
    });
    // 예약(출고 대기): 출고 예정 건의 품목, 단 내부확인 대기 차수(SH-2701-001)는 예약 전
    shipments.forEach(function (s) {
      if (s.status !== 'planned' || s.code === 'SH-2701-001') return;
      s.lines.forEach(function (l) { for (var i = 0; i < l.qty; i++) { var a = newAsset(l.model, s.branch, 'reserved', { ref: s.code, site: s.site }); a.hist.push([a.inDate, '입고', '구매 입고']); a.hist.push([K[s.contract].date, '예약', s.code + ' 출고 대기']); } });
    });
    // 계약예정: 예약을 건 견적
    quotes.forEach(function (q) {
      if (!q.reserved || q.status === 'won' || q.status === 'superseded' || q.status === 'change') return;
      q.lines.forEach(function (l) { for (var i = 0; i < l.qty; i++) { var a = newAsset(l.model, S[q.site].branch, 'planned', { ref: q.code, site: q.site }); a.hist.push([a.inDate, '입고', '구매 입고']); a.hist.push([q.date, '견적 예약', q.code]); } });
    });
    // 회수 완료된 자산: 검수 결과에 따라
    var inspections = [];
    var INSP = [
      ['RT-2609-001', 'PT-1500', ['정상', '정상', '정상', '정상']],
      ['RT-2610-002', 'AC-ST-23', ['감가']],
      ['RT-2611-003', 'DK-1400', ['정상', '정상', '중고', '중고']],
      ['RT-2611-003', 'CH-MSH-02', ['중고', '정상', '고장']],
      ['RT-2612-006', 'NB-16', [null]],
      ['RT-2612-007', 'PR-A4-40', ['고장']]];
    var inspSeq = 1;
    INSP.forEach(function (row) {
      var r = returns.filter(function (x) { return x.code === row[0]; })[0];
      row[2].forEach(function (res) {
        var model = row[1], st = 'avail';
        if (res === '중고' || res === '감가') model = row[1] + (res === '중고' ? '-U' : '-D');
        if (res === '고장') st = 'repair'; if (res === null) st = 'inspect';
        var a = newAsset(row[1], r.branch, st, {});   // 회수 자산은 회수한 지점 창고로 들어온다
        var origCode = a.code;
        // 이력 순서: 구매 입고 → 출고(렌탈) → 회수 입고 → 검수 → (중고·감가면) 모델코드 변경
        var outSh = shipments.filter(function (x) { return x.contract === r.contract && x.kind === 'out' && x.status === 'done' && x.lines.some(function (l) { return l.model === row[1]; }); })[0];
        a.inDate = addDays(outSh.date, -(7 + serial[row[1]] % 20));
        a.hist.push([a.inDate, '입고', '구매 입고']); a.hist.push([outSh.date, '출고', outSh.code + ' · ' + S[r.site].name]); a.hist.push([r.date, '회수 입고', r.code + ' · ' + S[r.site].name]);
        var codeChange = null;
        if (model !== row[1]) {
          serial[model] = (serial[model] || 0) + 1; a.code = model + '-' + pad(serial[model], 4); a.model = model;
          codeChange = [addDays(r.date, 2), '모델코드 변경', origCode + ' → ' + a.code + ' (' + res + ')'];
        }
        var insp = { code: 'IN-' + r.date.slice(2, 4) + r.date.slice(5, 7) + '-' + pad(inspSeq++, 3), ret: r.code, asset: a.code, model: row[1], result: res, date: res ? addDays(r.date, 2) : '', photo: (row[1] === 'CH-MSH-02' && res === '중고') ? 'photo-inspection-scuff' : '', fault: false, note: res === '중고' && row[1] === 'CH-MSH-02' ? '팔걸이 긁힘' : res === '고장' ? (row[1] === 'PR-A4-40' ? '급지 롤러 마모' : '가스 실린더 불량') : res === '감가' ? '외관 변색, 냉방 정상' : '', by: res ? 'u05' : '', branch: a.branch };
        if (res) a.hist.push([insp.date, '검수', res + (insp.note ? ' · ' + insp.note : '')]);
        if (codeChange) a.hist.push(codeChange);
        inspections.push(insp);
      });
    });
    // 분실(미반납) CH-MSH-02 1개 — 변상금
    var lost = newAsset('CH-MSH-02', 'BS', 'disposed', { site: 'ST-2604-009' }); lost.hist.push([lost.inDate, '입고', '구매 입고'], ['2026-04-20', '출고', '동광산업 녹산 사무동'], ['2026-11-18', '분실', 'RT-2611-003 미반납']);
    // 수리 대기(창고): CH-MSH-02 2개, 그 밖
    var REPAIRS = [
      ['RP-2610-001', 'MF-A3C-45', 'CT-2601-002', '2026-10-12', 'u10', '완료', 85000, true, '용지 걸림 반복'],
      ['RP-2611-002', 'AC-ST-23', 'CT-2602-004', '2026-11-04', 'u10', '완료', 120000, true, '냉방 약함 — 냉매 보충'],
      ['RP-2611-003', 'PR-A4-40', null, '2026-11-16', 'u05', '완료', 42000, false, '토너 센서 교체'],
      ['RP-2612-004', 'CH-MSH-02', null, '2026-12-08', 'u05', '수리 중', 0, false, '등판 메시 찢어짐'],
      ['RP-2612-005', 'CH-MSH-02', null, '2026-12-26', null, '접수', 0, false, '바퀴 파손 2개'],
      ['RP-2612-006', 'PR-A4-40', null, '2026-12-24', 'u05', '기사 배정', 0, false, '급지 롤러 마모(회수 검수 고장)'],
      ['RP-2612-007', 'AC-WL-09', 'CT-2606-005', '2026-12-21', 'u10', '수리 중', 0, true, '실외기 소음'],
      ['RP-2612-008', 'MF-A3C-45', 'CT-2612-007', '2026-12-29', 'u10', '완료', 60000, true, '정착기 온도 오류'],
      ['RP-2612-009', 'AC-ST-23', 'CT-2612-007', '2026-12-29', 'u10', '기사 배정', 0, true, '난방 전환 안 됨']];
    var repairs = REPAIRS.map(function (r) {
      var a;
      if (r[2]) a = assets.filter(function (x) { return x.model === r[1] && x.site === K[r[2]].site && x.status === 'rented'; })[0];
      else if (r[0] === 'RP-2612-006') a = assets.filter(function (x) { return x.model === 'PR-A4-40' && x.status === 'repair'; })[0];
      else { a = newAsset(r[1], 'HQ', r[5] === '완료' ? 'avail' : 'repair', {}); a.hist.push([a.inDate, '입고', '구매 입고']); }
      a.hist.push([r[3], '고장 접수', r[0] + ' · ' + r[8]]);
      if (r[5] === '완료') a.hist.push([addDays(r[3], r[0] === 'RP-2612-008' ? 1 : 2), '수리 완료', r[0]]);
      return { code: r[0], asset: a.code, model: r[1], site: r[2] ? K[r[2]].site : null, branch: r[2] ? K[r[2]].branch : 'HQ', date: r[3], tech: r[4], status: r[5], cost: r[6], visit: r[7], symptom: r[8], doneDate: r[5] === '완료' ? addDays(r[3], r[0] === 'RP-2612-008' ? 1 : 2) : '', visitTime: r[0] === 'RP-2612-008' ? '11:00' : r[0] === 'RP-2612-009' ? '16:00' : '' };
    });
    // 매각·폐기
    var DISP = [
      ['DP-2603-001', 'MF-A3C-25', '매각', '2026-03-20', 'HQ', '노후 장비 중고 매각', 1200000],
      ['DP-2606-002', 'PR-A4-40', '폐기', '2026-06-11', 'HQ', '메인보드 고장, 수리비 초과', 0],
      ['DP-2608-003', 'PT-1200', '망실', '2026-08-29', 'GN', '현장 공사 중 파손', 0],
      ['DP-2609-004', 'DK-1200', '매각', '2026-09-18', 'BS', '중고 판매(고객 요청)', 95000],
      ['DP-2611-005', 'CH-MSH-02', '분실', '2026-11-18', 'BS', 'RT-2611-003 미반납 1개', 0],
      ['DP-2612-006', 'AC-WL-06', '폐기', '2026-12-09', 'DJ', '열교환기 부식', 0],
      ['DP-2612-007', 'NB-14', '분실', '2026-12-11', 'HQ', '마루커머스 현장 분실 신고', 0]];
    var disposals = DISP.map(function (d) {
      var a = d[0] === 'DP-2611-005' ? lost : newAsset(d[1], d[4], 'disposed', {});
      if (d[0] !== 'DP-2611-005') a.hist.push([a.inDate, '입고', '구매 입고'], [d[3], d[2], d[5]]);
      return { code: d[0], asset: a.code, model: d[1], kind: d[2], date: d[3], branch: d[4], reason: d[5], amount: d[6], cost: M[d[1]].cost, penalty: 0, site: d[0] === 'DP-2611-005' ? 'ST-2604-009' : d[0] === 'DP-2612-007' ? 'ST-2609-004' : null };
    });
    // 분실 변상금 = 원가(취득가) → 매출 행
    disposals.forEach(function (d) {
      if (d.kind !== '분실') return;
      d.penalty = d.cost;
      var c = contracts.filter(function (x) { return x.site === d.site; })[0];
      var bd = addDays(d.date, 4);
      billing.push({ code: 'BL-' + c.code + '-P' + d.code.slice(-1), contract: c.code, round: 0, month: ym(bd), date: bd, amount: d.penalty, status: 'confirmed', kind: 'penalty', payments: d.code === 'DP-2611-005' ? [{ date: addDays(bd, 12), amount: d.penalty, by: 'u04' }] : [], invoice: null, note: d.model + ' 분실 변상금' });
      if (d.code === 'DP-2611-005') { var r3 = returns.filter(function (r) { return r.code === 'RT-2611-003'; })[0]; r3.penalty = d.penalty; }
    });
    // 매각 매출(판매)
    disposals.forEach(function (d) { if (d.kind === '매각') { billing.push({ code: 'BL-SALE-' + d.code.slice(3), contract: null, sale: d.code, branch: d.branch, round: 0, month: ym(d.date), date: d.date, amount: d.amount, status: 'confirmed', kind: 'sale', payments: [{ date: addDays(d.date, 3), amount: d.amount, by: 'u04' }], invoice: null, note: d.model + ' 중고 매각' }); } });

    // 가용 재고: 모델별 기본 가용 수량(지점 배분 50·20·18·12%)
    var AVAIL = { 'DK-1200': 26, 'DK-1400': 38, 'DK-1600': 21, 'DK-1800': 14, 'CH-MSH-02': 33, 'CH-MSH-05': 22, 'PT-1200': 48, 'PT-1500': 12, 'TB-1800': 7, 'TB-2400': 5,
      'CB-3D': 18, 'CB-4D': 11, 'MF-A3C-25': 4, 'MF-A3C-35': 6, 'MF-A3C-45': 3, 'PR-A4-40': 9, 'SD-20': 7, 'AC-ST-15': 8, 'AC-ST-23': 9, 'AC-ST-30': 3, 'AC-WL-06': 6, 'AC-WL-09': 4,
      'NB-14': 14, 'NB-16': 2, 'MN-27': 30, 'MN-32': 16, 'PJ-5000': 4 };   // 중고(-U)·감가(-D) 재고는 회수 검수에서만 생긴다
    var SPLIT = [['HQ', 0.5], ['GN', 0.2], ['DJ', 0.18], ['BS', 0.12]];
    Object.keys(AVAIL).forEach(function (code) {
      var have = assets.filter(function (a) { return a.model === code && a.status === 'avail'; }).length;
      var need = AVAIL[code] - have, given = 0;
      SPLIT.forEach(function (sp, i) {
        var n = i === SPLIT.length - 1 ? need - given : Math.round(need * sp[1]);
        if (M[code].pack > 1 && i < SPLIT.length - 1) n = Math.round(n / M[code].pack) * M[code].pack;
        given += n;
        for (var j = 0; j < n; j++) { var a = newAsset(code, sp[0], 'avail', {}); a.hist.push([a.inDate, '입고', '구매 입고']); }
      });
    });
    // 재고조사 진행 중 스캔(어제): 본사 창고 CH-MSH-02 6개, 오늘 입고 MN-27 6개
    var hqChairs = assets.filter(function (a) { return a.model === 'CH-MSH-02' && a.branch === 'DJ' && a.status === 'avail'; });
    var mn27 = assets.filter(function (a) { return a.model === 'MN-27' && a.branch === 'DJ' && a.status === 'avail'; }).slice(0, 6);
    mn27.forEach(function (a) { a.inDate = '2026-12-30'; a.hist = [['2026-12-30', '입고', 'PO-2612-006 구매 입고(스캔)']]; });

    // 구매·부족분
    var PURCH = [
      ['PO-2607-001', 'V-01', '2026-07-08', [['CH-MSH-02', 40], ['DK-1400', 20]], 'received', 'HQ'],
      ['PO-2608-002', 'V-03', '2026-08-05', [['AC-ST-23', 6], ['AC-ST-15', 4]], 'received', 'HQ'],
      ['PO-2609-003', 'V-04', '2026-09-02', [['NB-14', 20], ['MN-27', 20]], 'received', 'HQ'],
      ['PO-2610-004', 'V-01', '2026-10-06', [['CH-MSH-05', 24], ['DK-1800', 12]], 'received', 'HQ'],
      ['PO-2611-005', 'V-02', '2026-11-04', [['MF-A3C-35', 4], ['PR-A4-40', 4]], 'received', 'GN'],
      ['PO-2612-006', 'V-04', '2026-12-28', [['MN-27', 6]], 'received', 'DJ'],
      ['PO-2612-007', 'V-05', '2026-12-22', [['PT-1200', 16], ['CB-3D', 4]], 'ordered', 'DJ']];
    var purchases = PURCH.map(function (p) {
      return { code: p[0], vendor: p[1], date: p[2], lines: p[3].map(function (l) { return { model: l[0], qty: l[1], cost: M[l[0]].cost }; }), status: p[4], branch: p[5], by: 'u05', eta: p[4] === 'ordered' ? '2027-01-04' : addDays(p[2], p[0] === 'PO-2612-006' ? 2 : 7), receivedAt: p[4] === 'received' ? addDays(p[2], p[0] === 'PO-2612-006' ? 2 : 7) : '' };
    });
    var shortages = [{ id: 'SG-2612-001', model: 'MN-32', qty: 4, quote: 'QT-2612-030-01', site: 'ST-2612-030', date: '2026-12-14', status: 'open' }];

    // 지출
    var expenses = [], exSeq = 1;
    function addExp(kind, vendor, date, amount, branch, owner, extra) {
      var e = { code: 'EX-' + date.slice(2, 4) + date.slice(5, 7) + '-' + pad(exSeq++, 3), kind: kind, vendor: vendor, month: ym(date), date: date, amount: amount, branch: branch, owner: owner, payments: [], site: null, ref: null, memo: '' };
      for (var k in extra) e[k] = extra[k];
      expenses.push(e); return e;
    }
    purchases.forEach(function (p) {
      if (p.date < '2026-07-01') return;
      var amt = 0; p.lines.forEach(function (l) { amt += l.cost * l.qty; });
      var e = addExp('구매', p.vendor, p.date, amt, p.branch, 'u05', { ref: p.code, memo: p.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', ') });
      if (p.status === 'received' && p.date < '2026-12-01') e.payments.push({ date: addDays(p.date, 30), amount: amt });
      else if (p.status === 'received') e.payments.push({ date: '2026-12-30', amount: Math.round(amt * 0.5) });
    });
    ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].forEach(function (m) {
      BRANCHES.forEach(function (b) {
        var veh = VEHICLES.filter(function (v) { return v.branch === b.id; }).length;
        var e = addExp('기타', 'V-06', m + '-25', veh * 420000, b.id, b.id === 'HQ' ? 'u05' : b.id === 'DJ' ? 'u06' : b.id === 'GN' ? 'u03' : 'u02', { memo: '차량 임차·유류 ' + veh + '대' });
        if (m < '2026-12') e.payments.push({ date: addMonths(m + '-10', 1), amount: e.amount });
        // 매입: 포장재·설치 부자재 = 그 달 출고 품목 수 × 1,200원
        var items = 0; shipments.forEach(function (s) { if (s.branch === b.id && ym(s.date) === m && s.status === 'done') s.lines.forEach(function (l) { items += l.qty; }); });
        if (items) { var e2 = addExp('매입', 'V-05', m + '-28', items * 1200, b.id, 'u05', { memo: '포장재·설치 부자재(출고 ' + items + '개)' }); if (m < '2026-12') e2.payments.push({ date: addMonths(m + '-15', 1), amount: e2.amount }); }
      });
    });
    repairs.forEach(function (r) { if (r.status === '완료' && r.date >= '2026-07-01') { var vend = M[r.model].cat[0] === '냉난방기' ? 'V-03' : 'V-02'; var e = addExp('수리', vend, r.doneDate, r.cost, r.branch, 'u05', { site: r.site, ref: r.code, memo: r.model + ' ' + r.symptom }); if (r.doneDate < '2026-12-01') e.payments.push({ date: addDays(r.doneDate, 20), amount: r.cost }); } });
    expenses.sort(function (a, b) { return a.date < b.date ? -1 : 1; });

    // 재고조사
    function bookCount(model, branch) { return assets.filter(function (a) { return a.model === model && a.branch === branch && (a.status === 'avail' || a.status === 'repair' || a.status === 'inspect'); }).length; }
    var stocktakes = [
      { code: 'STK-2610-01', branch: 'DJ', date: '2026-10-28', status: 'done', by: 'u06', lines: ['DK-1400', 'CH-MSH-02', 'CB-3D', 'AC-ST-15'].map(function (m, i) { var b = bookCount(m, 'DJ'); return { model: m, book: b, counted: b - (i === 1 ? 2 : 0) }; }) },
      { code: 'STK-2611-02', branch: 'BS', date: '2026-11-26', status: 'done', by: 'u02', lines: ['DK-1400', 'CH-MSH-02', 'AC-ST-30', 'MF-A3C-35'].map(function (m, i) { var b = bookCount(m, 'BS'); return { model: m, book: b, counted: b + (i === 0 ? 1 : 0) }; }) },
      { code: 'STK-2612-03', branch: 'DJ', date: '2026-12-29', status: 'progress', by: 'u09', lines: ['CH-MSH-02', 'DK-1400', 'MN-27', 'PT-1200', 'NB-14'].map(function (m) { return { model: m, book: bookCount(m, 'DJ'), counted: 0, scanned: [] }; }) }];
    hqChairs.slice(0, 6).forEach(function (a) { stocktakes[2].lines[0].scanned.push(a.code); });
    stocktakes[2].lines[0].counted = 6;

    // 앱: 스캔 내역(오늘 8 + 어제 6)과 오늘 작업
    var scans = [], scSeq = 1;
    function addScan(date, time, mode, asset, ref, site, by) { scans.push({ id: 'SC-' + pad(scSeq++, 4), date: date, time: time, mode: mode, asset: asset.code, model: asset.model, ref: ref, site: site, by: by, web: true }); }
    hqChairs.slice(0, 6).forEach(function (a, i) { addScan('2026-12-29', '16:' + pad(12 + i * 3), 'count', a, 'STK-2612-03', null, 'u09'); });
    mn27.forEach(function (a, i) { addScan(TODAY, '07:' + pad(44 + i * 2), 'in', a, 'PO-2612-006', null, 'u09'); });
    var nbRet = assets.filter(function (a) { return a.model === 'NB-16' && a.status === 'inspect'; })[0];
    addScan(TODAY, '08:58', 'return', nbRet, 'RT-2612-006', 'ST-2611-012', 'u09');
    var nbNew = assets.filter(function (a) { return a.model === 'NB-16' && a.status === 'avail' && a.branch === 'DJ'; })[0];
    if (!nbNew) { nbNew = newAsset('NB-16', 'DJ', 'avail', {}); nbNew.hist.push([nbNew.inDate, '입고', '구매 입고']); }
    nbNew.status = 'rented'; nbNew.site = 'ST-2611-012'; nbNew.ref = 'SH-2612-042'; nbNew.hist.push(['2026-12-30', '교체 출고', 'SH-2612-042 · ' + S['ST-2611-012'].name]);
    SH['SH-2612-042'].lines[0].scanned.push(nbNew.code);
    addScan(TODAY, '08:41', 'out', nbNew, 'SH-2612-042', 'ST-2611-012', 'u09');
    // 교체 회수 자산은 렌탈 목록에서 빠졌으므로 같은 수가 유지되게 계약 자산 하나를 회수로 돌린다
    var oldNb = assets.filter(function (a) { return a.model === 'NB-16' && a.status === 'rented' && a.site === 'ST-2611-012' && a.code !== nbNew.code; })[0];
    oldNb.status = 'inspect'; oldNb.site = null; oldNb.ref = 'RT-2612-006'; oldNb.hist.push(['2026-12-30', '회수 입고', 'RT-2612-006 · 고장 교체 회수']);
    // 위에서 따로 만든 회수 검수 자산(nbRet)은 사실 oldNb와 같은 실물이어야 한다 → nbRet을 지우고 검수·스캔을 oldNb로 연결
    assets.splice(assets.indexOf(nbRet), 1);
    inspections.forEach(function (i) { if (i.asset === nbRet.code) i.asset = oldNb.code; });
    scans.forEach(function (s) { if (s.asset === nbRet.code) s.asset = oldNb.code; });
    scans.sort(function (a, b) { return (b.date + b.time) < (a.date + a.time) ? -1 : 1; });

    repairs.forEach(function (r) { if (r.code === 'RP-2612-008') { r.status = '기사 배정'; r.cost = 0; r.doneDate = ''; } });
    expenses = expenses.filter(function (e) { return e.ref !== 'RP-2612-008'; });
    assets.forEach(function (a) { if (a.hist.length && a.hist[a.hist.length - 1][1] === '수리 완료' && a.hist[a.hist.length - 1][2] === 'RP-2612-008') a.hist.pop(); });

    // 변경 이력 40건
    var AUD = [
      ['2026-12-29 17:42', '견적', 'QT-2612-034-01', '상태', '-', '작성 중', 'u02'],
      ['2026-12-29 16:05', '출고', 'SH-2612-043', '상태', '출고 예정', '출고 완료', 'u09'],
      ['2026-12-29 11:20', '고장·수리', 'RP-2612-008', '기사', '-', '박성우', 'u05'],
      ['2026-12-28 15:31', '견적', 'QT-2612-033-01', '상태', '-', '작성 중', 'u02'],
      ['2026-12-28 10:02', '배차', 'SH-2612-044', '방문 일시', '-', '2026-12-30 ' + visitTime(S['ST-2612-027'], '10:00') + ' · 최동민', 'u06'],
      ['2026-12-26 14:48', '고장·수리', 'RP-2612-005', '상태', '-', '접수', 'u05'],
      ['2026-12-24 09:12', '고객', 'C-0016', '담당', '한소영', '오재석', 'u01'],
      ['2026-12-24 13:40', '자산', 'PR-A4-40', '상태', '회수 입고', '수리 대기', 'u05'],
      ['2026-12-22 16:20', '구매', 'PO-2612-007', '상태', '-', '발주', 'u05'],
      ['2026-12-21 18:03', '계약', 'CT-2611-004', '변경내역서', '-', '차수 02 작성', 'u03'],
      ['2026-12-21 11:15', '고장·수리', 'RP-2612-007', '기사', '-', '박성우', 'u05'],
      ['2026-12-19 10:44', '계약', 'CT-2612-016', '전자서명', '서명 요청', '서명 완료', 'u02'],
      ['2026-12-18 15:09', '계약', 'CT-2612-016', '상태', '-', '등록', 'u02'],
      ['2026-12-17 14:22', '회수 지시', 'RT-2612-005', '연장 개월', '-', '6개월', 'u02'],
      ['2026-12-17 09:55', '계약', 'CT-2612-018', '전자서명', '서명 요청', '서명 완료', 'u06'],
      ['2026-12-16 17:30', '계약', 'CT-2612-018', '상태', '-', '등록', 'u06'],
      ['2026-12-15 10:10', '매출', 'BL-CT-2602-004-10', '상태', '미확정', '확정', 'u04'],
      ['2026-12-14 16:35', '견적', 'QT-2612-030-01', '상태', '작성 중', '발송', 'u02'],
      ['2026-12-11 15:00', '매각·폐기', 'DP-2612-007', '구분', '-', '분실', 'u05'],
      ['2026-12-10 09:31', '매출', 'BL-CT-2601-002-11', '상태', '미확정', '확정', 'u04'],
      ['2026-12-09 17:12', '매각·폐기', 'DP-2612-006', '구분', '-', '폐기', 'u06'],
      ['2026-12-09 11:48', '견적', 'QT-2612-029-01', '재고 예약', '없음', '예약 29개', 'u02'],
      ['2026-12-08 14:03', '고장·수리', 'RP-2612-004', '상태', '접수', '수리 중', 'u05'],
      ['2026-12-05 09:20', '매출', 'BL-CT-2603-003-09', '상태', '미확정', '확정', 'u04'],
      ['2026-12-02 17:50', '견적', 'QT-2612-031-01', '상태', '작성 중', '발송', 'u02'],
      ['2026-12-01 09:00', '단가표', '2026-12-01', '적용', '2026-07-01판', '2026-12-01판', 'u04'],
      ['2026-11-30 18:10', '월 마감', '2026-11', '상태', '열림', '마감', 'u04'],
      ['2026-11-26 17:40', '재고조사', 'STK-2611-02', '상태', '진행 중', '완료', 'u02'],
      ['2026-11-20 10:25', '검품·검수', 'CH-MSH-02', '모델코드', 'CH-MSH-02', 'CH-MSH-02-U', 'u05'],
      ['2026-11-18 16:42', '반납', 'RT-2611-003', '미반납', '0', '1', 'u11'],
      ['2026-11-12 13:05', '고객', 'C-0010', '과세구분', '과세', '영세', 'u04'],
      ['2026-11-06 15:33', '고장·수리', 'RP-2611-002', '상태', '수리 중', '완료', 'u10'],
      ['2026-11-05 11:00', '배송·설치', 'CT-2610-008', '설치 결과', '미설치', '설치 완료', 'u11'],
      ['2026-11-03 15:20', '배송·설치', 'CT-2610-008', '설치 결과', '-', '미설치 · 2026-11-05 재방문', 'u11'],
      ['2026-10-31 18:00', '월 마감', '2026-10', '상태', '열림', '마감', 'u04'],
      ['2026-10-28 17:05', '재고조사', 'STK-2610-01', '상태', '진행 중', '완료', 'u06'],
      ['2026-10-14 16:50', '고장·수리', 'RP-2610-001', '상태', '수리 중', '완료', 'u10'],
      ['2026-10-01 09:10', '사용자', '윤가람', '권한', '영업', '지점(대전)', 'u01'],
      ['2026-09-18 14:30', '매각·폐기', 'DP-2609-004', '매각 금액', '-', '95,000', 'u06'],
      ['2026-07-01 09:00', '단가표', '2026-07-01', '적용', '2026-01-01판', '2026-07-01판', 'u04']];
    AUD.forEach(function (a) { audit.push({ at: a[0], area: a[1], target: a[2], field: a[3], from: a[4], to: a[5], by: a[6] }); });
    var closings = [{ month: '2026-10', value: 0, at: '2026-10-31 18:00', by: 'u04' }, { month: '2026-11', value: 0, at: '2026-11-30 18:10', by: 'u04' }];


    // ---------- 운영 중인 장기 계약(본사·지점 전체 규모) ----------
    // [고객명, 지점, 유형(o 사무실·c 상담센터·s 현장사무소), 좌석 수, 주소]
    var BULK = [
      ['(주)한빛생명 고객지원센터', 'HQ', 'c', 160, '서울 영등포구 국제금융로 10'], ['(주)청운건설', 'GN', 's', 60, '경기 화성시 동탄첨단산업1로 27'],
      ['(주)미래로택배', 'HQ', 'c', 120, '서울 송파구 송파대로 201'], ['(주)새빛반도체', 'GN', 'o', 100, '경기 용인시 기흥구 삼성로 1'],
      ['(주)대한에너지솔루션', 'DJ', 'o', 72, '대전 유성구 엑스포로 325'], ['(주)남해조선', 'BS', 's', 80, '부산 영도구 해양로 195'],
      ['(주)온누리보험', 'HQ', 'c', 200, '서울 중구 남대문로 63'], ['(주)스마트팩토리랩', 'GN', 'o', 48, '경기 안양시 동안구 시민대로 230'],
      ['(주)한강플랜트', 'HQ', 's', 100, '서울 강서구 마곡중앙로 161'], ['(주)금강통신', 'DJ', 'c', 120, '대전 서구 대덕대로 176'],
      ['(주)부광물산', 'BS', 'o', 60, '부산 해운대구 센텀중앙로 97'], ['(주)씨앤에스커머스', 'HQ', 'c', 160, '서울 구로구 디지털로31길 12'],
      ['(주)세종도시개발', 'DJ', 's', 72, '세종 갈매로 363'], ['(주)경인전자', 'GN', 'o', 80, '경기 부천시 길주로 1'],
      ['(주)대양해운', 'BS', 'o', 48, '부산 중구 충장대로 9'], ['(주)한누리종합건설', 'HQ', 's', 120, '서울 중구 을지로 100'],
      ['(주)하나로티켓', 'HQ', 'c', 100, '서울 마포구 상암산로 76'], ['(주)미래구조기술', 'HQ', 'o', 60, '서울 중구 을지로 100'],
      ['(주)태평양제약', 'GN', 'o', 72, '경기 성남시 수정구 창업로 42'], ['(주)동해그린에너지', 'BS', 's', 60, '울산 남구 테크노산업로 55'],
      ['(주)유니온헬스케어', 'DJ', 'o', 48, '대전 유성구 테크노중앙로 67'], ['(주)코리아렌터카 콜센터', 'HQ', 'c', 120, '서울 강남구 남부순환로 2621'],
      ['(주)에이스물류', 'GN', 's', 48, '경기 이천시 부발읍 경충대로 2091'], ['(주)한성아카데미', 'HQ', 'o', 80, '서울 서초구 강남대로 465'],
      ['(주)서울시티가스', 'HQ', 'c', 100, '서울 성동구 왕십리로 222'], ['(주)대전바이오텍', 'DJ', 'o', 60, '대전 유성구 유성대로 1689'],
      ['(주)광안리조트', 'BS', 'o', 40, '부산 수영구 광안해변로 219'], ['(주)정우엔지니어링', 'HQ', 's', 80, '서울 금천구 가산디지털1로 168']];
    var PKG = {
      o: function (n) { return [['DK-1400', n], ['CH-MSH-05', n], ['MN-27', n], ['NB-14', n], ['MF-A3C-45', Math.ceil(n / 40)], ['AC-ST-30', Math.ceil(n / 40)]]; },
      c: function (n) { return [['DK-1200', n], ['CH-MSH-05', n], ['PT-1200', n], ['MN-27', n], ['NB-14', n], ['MF-A3C-35', Math.ceil(n / 50)], ['AC-ST-30', Math.ceil(n / 40)]]; },
      s: function (n) { return [['DK-1600', n], ['CH-MSH-05', n], ['NB-16', n], ['MN-32', n], ['CB-4D', n / 4], ['MF-A3C-35', Math.ceil(n / 30)], ['AC-ST-23', Math.ceil(n / 20)]]; } };
    var SITE_NAME = { o: ' 본사 사무실', c: ' 상담센터', s: ' 현장사무소' };
    var OWNER = { HQ: 'u02', GN: 'u03', DJ: 'u06', BS: 'u02' };
    BULK.forEach(function (b, i) {
      var start = addMonths('2024-02-01', i + (i >= 2 ? 1 : 0)).slice(0, 8) + pad(5 + (i * 7) % 20), cdate = addDays(start, -14), qdate = addDays(cdate, -7);
      // 코드 연월은 각 기록의 날짜 연월(현장·견적 = 견적일, 계약 = 계약일, 출고 = 출고일). '2404'가 들어가는 코드는 만들지 않는다(오류 문구와 혼동)
      while ([start, cdate, qdate].some(function (d) { return d.slice(0, 7) === '2024-04'; })) { start = addDays(start, 7); cdate = addDays(start, -14); qdate = addDays(cdate, -7); }
      var ym4 = qdate.slice(2, 4) + qdate.slice(5, 7), cym = cdate.slice(2, 4) + cdate.slice(5, 7), no = pad(101 + i, 3);
      var cu = { code: 'C-' + pad(19 + i, 4), name: b[0], tax: '과세', branch: b[1], owner: OWNER[b[1]], bizNo: (120 + i * 7) + '-8' + (i % 7 + 1) + '-' + pad((i * 4271 + 13007) % 100000, 5), addr: b[4], phone: '0' + (b[1] === 'BS' ? '51' : b[1] === 'DJ' ? '42' : b[1] === 'GN' ? '31' : '2') + '-' + (3100 + i * 113) + '-' + pad((i * 2711 + 1000) % 10000, 4), created: addDays(qdate, -20) };
      customers.push(cu); C[cu.code] = cu;
      var site = { code: 'ST-' + ym4 + '-' + no, name: b[0].replace(/\(주\)/, '').split(' ')[0] + SITE_NAME[b[2]], addr: b[4], customer: cu.code, branch: b[1], owner: cu.owner, memo: '' };
      sites.push(site); S[site.code] = site;
      var dc = b[3] >= 160 ? 0.08 : b[3] >= 100 ? 0.05 : 0.03, billDay = [5, 10, 15][i % 3];
      var lines = PKG[b[2]](b[3]).map(function (l) { return { model: l[0], qty: l[1], price: priceAt(l[0], qdate) }; });
      var qcode = 'QT-' + site.code.slice(3) + '-01';
      quotes.push({ code: qcode, site: site.code, rev: 1, date: qdate, status: 'won', months: 36, billDay: billDay, dc: dc, pay: 'rent', lines: lines.map(function (l) { return { space: l.model.indexOf('DK') === 0 || l.model.indexOf('CH') === 0 || l.model.indexOf('PT') === 0 ? '업무공간' : '공용', model: l.model, qty: l.qty, price: l.price }; }), extras: [], sentLog: [{ at: qdate + ' 10:00', to: cu.name, by: cu.owner }], reserved: false, by: cu.owner, memo: '' });
      var fee = 0; lines.forEach(function (l) { fee += INSTALL_FEE[M[l.model].cat[0]] * l.qty; }); quotes[quotes.length - 1].extras.push({ name: '설치비', amount: fee });
      var c = { code: 'CT-' + cym + '-' + no, quote: qcode, site: site.code, customer: cu.code, branch: b[1], owner: cu.owner, date: cdate, start: start, end: addDays(addMonths(start, 36), -1), months: 36, billDay: billDay, dc: dc, pay: 'rent', lines: lines, sign: 'signed', revisions: [], files: [] };
      contracts.push(c); K[c.code] = c;
      var shc = 'SH-' + start.slice(2, 4) + start.slice(5, 7) + '-' + no;
      var sh = { code: shc, contract: c.code, site: site.code, branch: b[1], date: start, kind: 'out', rev: 1, status: 'done', lines: lines.map(function (l) { return { model: l.model, qty: l.qty, scanned: [] }; }), doneAt: start + ' 17:30', modelChanges: [] };
      shipments.push(sh); SH[shc] = sh;
      dispatches.push({ id: 'DP-' + shc.slice(3), shipment: shc, driver: drivers[b[1]], vehicle: vehicleOf[b[1]], date: start, time: '08:30', regDate: addDays(start, -3), fee: 30000 + lines.reduce(function (t, l) { return t + l.qty; }, 0) * 1000, result: { state: 'installed', at: start + ' 17:30', photos: [], reason: '', revisit: '', note: '' }, note: '' });
      lines.forEach(function (l) { for (var k = 0; k < l.qty; k++) { var a = newAsset(l.model, b[1], 'rented', { site: site.code, ref: shc, b: 1 }); a.inDate = addDays(start, -(5 + serial[l.model] % 20)); } });
      var amt = Math.round(lines.reduce(function (t, l) { return t + l.price * l.qty; }, 0) * (1 - dc)), round = 1;
      for (var d = addMonths(ym(start) + '-' + pad(billDay), 1); d <= '2026-12-31'; d = addMonths(d, 1), round++) {
        var payDate = addDays(d, 12 + (i * 5 + round) % 10), late = (i === 5 && ym(d) === '2026-10') || (i === 13 && ym(d) === '2026-09') || (i === 20 && ym(d) === '2026-11');
        var bl = { code: 'BL-' + c.code + '-' + pad(round), contract: c.code, round: round, month: ym(d), date: d, amount: amt, status: 'confirmed', kind: 'rent', payments: !late && payDate < TODAY ? [{ date: payDate, amount: amt, by: 'u04' }] : [], invoice: null, confirmedAt: d };
        billing.push(bl);
        var inv = { no: apprNo(d), billing: [bl.code], customer: cu.code, method: i % 9 === 4 ? 'bulk' : 'normal', type: '세금계산서', issueDate: d, amount: amt, vat: Math.round(amt * 0.1), nts: 'sent', ntsAt: addDays(d, 1) + ' 09:00', shares: [], parts: [] };
        invoices.push(inv); bl.invoice = inv.no;
      }
    });
    // 대전 장기 계약의 부분 회수 예정(오늘 오후): 대한에너지솔루션 모니터 4대
    (function () {
      var c = contracts.filter(function (x) { return x.customer === customers.filter(function (u) { return u.name === '(주)대한에너지솔루션'; })[0].code; })[0];
      var r = { code: 'RT-2612-010', contract: c.code, site: c.site, branch: c.branch, kind: 'part', date: TODAY, time: '15:00', driver: 'u09', status: 'planned', lines: [{ model: 'MN-27', qty: 4, returned: 0, lost: 0 }], extendMonths: 0, extendAmount: 0, penalty: 0, regDate: '2026-12-23', confirmFile: '', prevDriver: 'u09' };
      returns.push(r);
      assets.filter(function (a) { return a.site === c.site && a.model === 'MN-27' && a.status === 'rented'; }).slice(0, 4).forEach(function (a) { a.status = 'retplan'; a.hist = a.hist || []; a.hist.push([r.regDate, '회수 지시', r.code + ' · ' + r.date + ' 회수 예정']); });
    })();
    // 대전지점 배송기사 최동민의 오늘 일정(모두 대전·세종권, 시간순). 시각은 배차·회수 기록에서 읽는다
    var dpOf = function (sh) { return dispatches.filter(function (d) { return d.shipment === sh; })[0]; }, rtOf = function (c) { return returns.filter(function (r) { return r.code === c; })[0]; };
    var r9 = rtOf('RT-2612-009'), r10 = rtOf('RT-2612-010'), d44 = dpOf('SH-2612-044');
    var tasks = [
      { id: 'TK-01', time: '07:30', kind: 'in', ref: 'PO-2612-006', site: null, place: '대전지점 창고', items: 'MN-27 모니터 27형 ×6', status: 'done', doneAt: '07:58' },
      { id: 'TK-02', time: dpOf('SH-2612-042').time, kind: 'swap', ref: 'SH-2612-042', site: 'ST-2611-012', items: 'NB-16 노트북 16형 ×1 (고장 교체품 전달)', status: 'done', doneAt: '08:44' },
      { id: 'TK-03', time: rtOf('RT-2612-006').time, kind: 'return', ref: 'RT-2612-006', site: 'ST-2611-012', items: 'NB-16 노트북 16형 ×1 (고장품 회수)', status: 'done', doneAt: '09:02' },
      { id: 'TK-04', time: pad(parseInt(d44.time, 10) - 1) + ':00', kind: 'load', ref: 'SH-2612-044', site: 'ST-2612-027', place: '대전지점 창고', items: 'CH-MSH-02 메시 의자 표준형 ×10', status: 'todo' },
      { id: 'TK-05', time: d44.time, kind: 'install', ref: 'SH-2612-044', site: 'ST-2612-027', items: 'CH-MSH-02 메시 의자 표준형 ×10 설치', status: 'todo' },
      { id: 'TK-06', time: r9.time, kind: 'return', ref: r9.code, site: r9.site, items: r9.lines.map(function (l) { return l.model + ' ' + M[l.model].name + ' ×' + l.qty; }).join(', '), status: 'todo' },
      { id: 'TK-07', time: r10.time, kind: 'return', ref: r10.code, site: r10.site, items: r10.lines.map(function (l) { return l.model + ' ' + M[l.model].name + ' ×' + l.qty; }).join(', '), status: 'todo' },
      { id: 'TK-08', time: '16:30', kind: 'in', ref: 'PO-2612-007', site: null, place: '대전지점 창고', items: 'PT-1200 데스크 파티션 1200 ×16, CB-3D 철제 캐비닛 3단 ×4', status: 'todo' },
      { id: 'TK-09', time: '17:30', kind: 'count', ref: 'STK-2612-03', site: null, place: '대전지점 창고', items: '재고조사 실사 6 / ' + stocktakes[2].lines.reduce(function (s, l) { return s + l.book; }, 0), status: 'todo' }];
    tasks.forEach(function (t) { t.by = 'u09'; });
    // 고정 운영비: 창고 임대료·설치 인력 도급(지점별 월 고정)
    var OPEX = { HQ: [21000000, 24000000], GN: [9500000, 12000000], DJ: [7200000, 9600000], BS: [6000000, 8000000] }, opSeq = 101;
    ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].forEach(function (mo) {
      Object.keys(OPEX).forEach(function (br) {
        [['V-07', 0, '창고 임대료'], ['V-08', 1, '배송·설치 인력 도급']].forEach(function (x) {
          var dt = mo + '-25', amt = OPEX[br][x[1]];
          expenses.push({ code: 'EX-' + mo.slice(2, 4) + mo.slice(5, 7) + '-' + pad(opSeq++, 3), kind: '기타', vendor: x[0], month: mo, date: dt, amount: amt, branch: br, owner: br === 'HQ' ? 'u04' : OWNER[br], payments: dt < TODAY ? [{ date: dt, amount: amt }] : [], site: null, ref: null, memo: x[2] + ' · ' + BRANCHES.filter(function (q) { return q.id === br; })[0].name });
        });
      });
    });

    var state = {
      v: 1, today: TODAY,
      session: { userId: 'u01', role: 'admin', branch: 'HQ', loggedIn: true },
      appSession: { userId: 'u09', loggedIn: true },
      prefs: { favorites: ['quotes', 'stock', 'sales'], columns: {} },
      models: models, customers: customers, vendors: vendors, sites: sites, quotes: quotes, contracts: contracts, shipments: shipments, dispatches: dispatches,
      returns: returns, billing: billing, invoices: invoices, expenses: expenses, purchases: purchases, shortages: shortages, repairs: repairs, inspections: inspections,
      disposals: disposals, stocktakes: stocktakes, closings: closings, scans: scans, tasks: tasks, audit: audit, assets: assets, seq: { quoteSite: 35, customer: customers.length + 1, model: 1, purchase: 8, repair: 10, disposal: 8, returnOrder: 9, stocktake: 4, contract: 19, invoice: invSeq }
    };
    // 월말 재고자산(마감 값) = 그 시점 보유 자산 원가 합 − 누적 감가(단순화: 보유 자산 원가 × 0.7)
    closings.forEach(function (c) { c.value = Math.round(stockValue(state) * (c.month === '2026-10' ? 1.012 : 1.006)); });
    return state;
  }
  function shareSplit(amount, shares) {
    var out = [], used = 0;
    shares.forEach(function (s, i) { var a = i === shares.length - 1 ? amount - used : Math.floor(amount * s[1] / 100); used += a; out.push({ name: s[0], ratio: s[1], amount: a }); });
    return out;
  }
  function stockValue(st) { var M = mapBy(st.models, 'code'), v = 0; st.assets.forEach(function (a) { if (a.status !== 'disposed' && a.status !== 'sold') v += M[a.model].cost * 0.7; }); return Math.round(v / 1000) * 1000; }
  function mapBy(list, key) { var o = {}; list.forEach(function (x) { o[x[key]] = x; }); return o; }

  // ---------- 저장소 ----------
  var state = null;
  function load() {
    if (state) return state;
    try { var raw = localStorage.getItem(KEY); if (raw) { state = JSON.parse(raw); if (state.v === 1) return state; } } catch (e) { /* 손상되면 새로 만든다 */ }
    state = generate(); save(); return state;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 시 메모리로만 */ } }
  function reset() { localStorage.removeItem(KEY); state = null; }
  function reload() { state = null; return load(); }

  // ---------- 파생 계산 ----------
  var STATUS_COLS = [['available', '가용', 'avail'], ['reserved', '예약', 'reserved'], ['planned', '계약예정', 'planned'], ['rented', '렌탈', 'rented'], ['retplan', '회수예정', 'retplan'], ['unusable', '불용', null]];
  function stock(st, branch) {
    var out = {};
    st.models.forEach(function (m) { out[m.code] = { available: 0, reserved: 0, planned: 0, rented: 0, retplan: 0, unusable: 0, total: 0 }; });
    st.assets.forEach(function (a) {
      if (branch && a.branch !== branch) return;
      var o = out[a.model]; if (!o) return;
      if (a.status === 'disposed' || a.status === 'sold') return;
      var k = a.status === 'avail' ? 'available' : (a.status === 'repair' || a.status === 'inspect') ? 'unusable' : a.status;
      o[k]++; o.total++;
    });
    return out;
  }
  function dailyOut(st, model) {   // 최근 90일 렌탈 출고량 ÷ 90
    var n = 0, from = addDays(TODAY, -90);
    st.shipments.forEach(function (s) { if (s.status === 'done' && s.date >= from) s.lines.forEach(function (l) { if (l.model === model) n += l.qty; }); });
    return n / 90;
  }
  function billingOf(st, b) { var paid = 0; b.payments.forEach(function (p) { paid += p.amount; }); return { paid: paid, unpaid: b.status === 'confirmed' ? b.amount - paid : 0, unissued: b.status === 'confirmed' && !b.invoice && b.kind !== 'sale' ? b.amount : 0 }; }
  function contractMonthly(c) { var s = 0; c.lines.forEach(function (l) { s += l.price * l.qty; }); return Math.round(s * (1 - c.dc)); }
  function quoteTotals(q, M) {
    var gross = 0, lump = 0, extras = 0;
    q.lines.forEach(function (l) { gross += l.price * l.qty; lump += r1000(l.price * 24 * 0.9) * l.qty; });
    q.extras.forEach(function (e) { extras += e.amount; });
    return { gross: gross, monthly: Math.round(gross * (1 - q.dc)), lump: Math.round(lump * (1 - q.dc)), extras: extras, total: Math.round(gross * (1 - q.dc)) * (q.months || 1) + extras };
  }
  function branchOfBilling(st, b) { if (b.branch) return b.branch; var c = st.contracts.filter(function (x) { return x.code === b.contract; })[0]; return c ? c.branch : 'HQ'; }
  // 월 지표(메인·보고서 공통): 매출 = 그 달 확정 청구, 감가 = 그 달 걸친 렌탈 계약 품목 원가 ÷ 36, 지출 = 구매 제외(구매는 자산 취득)
  function dashboard(st, scope, month) {
    month = month || '2026-12';
    var M = mapBy(st.models, 'code'), end = month + '-31', start = month + '-01';
    var inB = typeof scope === 'function' ? scope : function (br) { return !scope || br === scope; };
    var revenue = 0, rentRev = 0, saleRev = 0, unpaid = 0, aging = [0, 0, 0, 0], agingN = [0, 0, 0, 0];
    st.billing.forEach(function (b) {
      var br = branchOfBilling(st, b); if (!inB(br)) return;
      if (b.status === 'confirmed' && b.month === month) { revenue += b.amount; if (b.kind === 'rent') rentRev += b.amount; else if (b.kind !== 'penalty') saleRev += b.amount; }
      var f = billingOf(st, b);
      if (f.unpaid > 0 && b.date <= TODAY) { unpaid += f.unpaid; var age = diffDays(TODAY, b.date), k = age <= 30 ? 0 : age <= 60 ? 1 : age <= 90 ? 2 : 3; aging[k] += f.unpaid; agingN[k]++; }
    });
    var dep = 0; st.contracts.forEach(function (c) { if (c.pay !== 'rent' || c.start > end || c.end < start || !inB(c.branch)) return; c.lines.forEach(function (l) { dep += M[l.model].cost / 36 * l.qty; }); });
    var exp = 0; st.expenses.forEach(function (e) { if (e.month === month && e.kind !== '구매' && inB(e.branch)) exp += e.amount; });
    var loss = 0; st.disposals.forEach(function (d) { if (d.kind !== '매각' && inB(d.branch) && d.date.slice(0, 7) <= month) loss += d.cost - d.penalty; });
    return { rev: revenue, revenue: revenue, rentRev: rentRev, saleRev: saleRev, dep: Math.round(dep), exp: exp, profit: Math.round(revenue - dep - exp), unpaid: unpaid, aging: aging, agingN: agingN, loss: loss };
  }
  // 자산 이력: 대량 장기 계약 자산(b)은 입고·출고 기록을 출고 건에서 만든다
  function histOf(st, a) {
    var base = [];
    if (a.b) { var sh = st.shipments.filter(function (x) { return x.code === a.ref; })[0], site = sh && st.sites.filter(function (x) { return x.code === sh.site; })[0]; base = [[a.inDate, '입고', '구매 입고']]; if (sh) base.push([sh.date, '출고', sh.code + (site ? ' · ' + site.name : '')]); }
    return base.concat(a.hist || []);
  }


  root.RD = {
    KEY: KEY, TODAY: TODAY, NOW_TIME: NOW_TIME, BRANCHES: BRANCHES, USERS: USERS, ROLE_NAME: ROLE_NAME, VEHICLES: VEHICLES, CATS: CATS, PRICE_TABLES: PRICE_TABLES, INSTALL_FEE: INSTALL_FEE, STATUS_COLS: STATUS_COLS,
    load: load, save: save, reset: reset, reload: reload, generate: generate,
    r100: r100, r1000: r1000, pad: pad, addDays: addDays, diffDays: diffDays, addMonths: addMonths, dow: dow, num: num, won: won, md: md, mapBy: mapBy,
    tablePrice: tablePrice, tableFor: tableFor, stock: stock, dailyOut: dailyOut, billingOf: billingOf, contractMonthly: contractMonthly, quoteTotals: quoteTotals, dashboard: dashboard, histOf: histOf, shareSplit: shareSplit, stockValue: stockValue, branchOfBilling: branchOfBilling,
    user: function (id) { for (var i = 0; i < USERS.length; i++) if (USERS[i].id === id) return USERS[i]; return null; },
    branch: function (id) { for (var i = 0; i < BRANCHES.length; i++) if (BRANCHES[i].id === id) return BRANCHES[i]; return null; },
    vehicle: function (id) { for (var i = 0; i < VEHICLES.length; i++) if (VEHICLES[i].id === id) return VEHICLES[i]; return null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
