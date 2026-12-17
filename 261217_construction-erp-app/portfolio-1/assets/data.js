/* 공사이음 샘플 데이터. 회사·공사·사람·금액은 모두 가상이다. 합계는 화면에서 이 원자료로 계산한다. */
(function () {
  'use strict';
  var T = '2026.12.17', Y = '2026.12.16';
  function hm(h, m) { return h * 60 + (m || 0); }
  function msg(id, from, date, time, o) { return Object.assign({ id: id, from: from, date: date, time: time, type: 'text', confirm: [] }, o); }
  function sys(id, date, text) { return { id: id, type: 'system', date: date, time: 0, text: text }; }
  function worker(id, v, name, phone, h, m) { return { id: id, v: v, name: name, phone: phone, date: T, in: hm(h, m), out: null, src: '명단', gongsu: 1 }; }
  function vendor(id, trade, name, contract, paid, last) { return { id: id, trade: trade, name: name, contract: contract, paid: paid, last: last }; }
  function gantt(trade, work, v, p1, p2, a1, a2, reason) { return { trade: trade, work: work, v: v, plan: [p1, p2], act: [a1, a2], reason: reason || '' }; }
  function doc(id, no, kind, title, pid, by, date, amount, boxes, o) {
    return Object.assign({ id: id, no: no, kind: kind, title: title, pid: pid, by: by, date: date, amount: amount, boxes: boxes, done: {}, viewers: [], files: [], lines: [], memo: '' }, o);
  }

  function nuri() {
    var m = {
      park: { id: 'park', role: 'site', name: '박도현', team: '공사팀', pos: '대리', img: 'profile-park', phone: '010-0000-1182' },
      lee: { id: 'lee', role: 'hq', name: '이하린', team: '공사관리팀', pos: '과장', img: 'profile-lee', phone: '010-0000-2051' },
      jung: { id: 'jung', role: 'office', name: '정유나', team: '경영지원팀', pos: '사원', img: 'profile-jung', phone: '010-0000-3374' },
      seo: { id: 'seo', role: 'design', name: '서민재', team: '설계팀', pos: '팀장', img: 'profile-seo', phone: '010-0000-4416' },
      choi: { id: 'choi', role: 'site', name: '최민석', team: '공사팀', pos: '현장 주임', img: 'profile-choi', phone: '010-0000-5093' },
      bae: { id: 'bae', role: 'design', name: '배소연', team: '설계팀', pos: '대리', img: 'profile-bae', phone: '010-0000-6627' },
      noh: { id: 'noh', role: 'site', name: '노재현', team: '공사팀', pos: '차장', img: 'profile-noh', phone: '010-0000-7740' },
      lim: { id: 'lim', role: 'office', name: '임가은', team: '자재구매', pos: '주임', img: 'profile-lim', phone: '010-0000-8809' }
    };
    var projects = [
      { id: 'p1', name: '서초 라온빌딩 4층 사무실', short: '라온빌딩', img: 'site-office', from: '2026.11.02', to: '2027.01.22', progress: 62, contract: 486000000, baseCost: 412600000, roles: ['site', 'hq', 'office', 'design'], room: 'r1', manager: 'noh', qrAt: '4층 승강기 앞, 1층 하역장', wx: ['서초구', '맑음', 3, -4],
        adjustments: [
          { id: 'a1', date: '2026.12.08', title: '전기 콘센트 증설', before: 38200000, after: 40900000, state: '반영됨', why: '발주처 요청으로 회의실 콘센트 14구 추가' },
          { id: 'a2', date: '2026.12.11', title: '타일 사양 변경', before: 21500000, after: 23200000, state: '반영됨', why: '벽타일 300×600 무광으로 변경' },
          { id: 'a3', date: '2026.12.16', title: '설비 배관 증설', before: 34500000, after: 35700000, state: '결재 중', doc: 'D3', why: '탕비실 배수 위치 이동' }],
        vendors: [vendor('daon', '철거', '다온철거', 18000000, 18000000, '2026.11.20'), vendor('gyeolmok', '목공', '결목공방', 96000000, 57600000, '2026.12.10'), vendor('bitgil', '전기', '빛길전기', 40900000, 20450000, '2026.12.10'), vendor('mulgyeol', '설비', '물결설비', 34500000, 17250000, '2026.12.04'), vendor('nemo', '타일', '네모타일', 23200000, 0, '')],
        labor: [{ v: 'daon', prev: 36, adj: 0 }, { v: 'gyeolmok', prev: 142, adj: 0 }, { v: 'bitgil', prev: 61, adj: 0 }, { v: 'mulgyeol', prev: 48, adj: 0 }, { v: 'nemo', prev: 0, adj: 0 }],
        workers: [worker('w1', 'gyeolmok', '강태식', '010-0000-1120', 7, 4), worker('w2', 'gyeolmok', '오준혁', '010-0000-1347', 7, 6), worker('w3', 'gyeolmok', '문기범', '010-0000-1408', 7, 11), worker('w4', 'gyeolmok', '신우철', '010-0000-1566', 7, 15), worker('w5', 'gyeolmok', '하성진', '010-0000-1792', 7, 22), worker('w6', 'bitgil', '조영배', '010-0000-2208', 7, 9), worker('w7', 'bitgil', '권도일', '010-0000-2231', 7, 13), worker('w8', 'bitgil', '남상우', '010-0000-2645', 7, 31), worker('w9', 'mulgyeol', '유병철', '010-0000-3019', 7, 18), worker('w10', 'mulgyeol', '백인호', '010-0000-3382', 7, 26)],
        advances: [{ id: 'v1', date: '2026.12.04', by: 'lee', use: '현장 사무실 비품', amount: 450000, state: '정산' }, { id: 'v2', date: '2026.12.10', by: 'park', use: '소형 자재 현장 구매', amount: 500000, state: '정산' }, { id: 'v3', date: '2026.12.15', by: 'park', use: '폐기물 운반', amount: 300000, state: '미정산' }],
        gantt: [gantt('목공', '천장틀 설치', 'gyeolmok', 14, 17, 14, 17), gantt('전기', '배선 2차', 'bitgil', 14, 16, 14, 17, '분전반 자재 늦게 입고'), gantt('설비', '냉난방 배관', 'mulgyeol', 15, 18, 15, 18), gantt('타일', '화장실 벽타일', 'nemo', 18, 19, 18, 19), gantt('금속', '유리 파티션 실측', '', 19, 19, 19, 19)] },
      { id: 'p2', name: '성수 모아카페 리모델링', short: '모아카페', img: 'site-cafe', from: '2026.10.19', to: '2026.12.30', progress: 88, contract: 186000000, baseCost: 162924000, roles: ['site', 'hq', 'office'], room: 'r2', manager: 'noh', qrAt: '카페 출입문 안쪽', wx: ['성동구', '맑음', 3, -3],
        adjustments: [{ id: 'a4', date: '2026.12.02', title: '바 테이블 상판 변경', before: 12800000, after: 14300000, state: '반영됨', why: '상판 두께 30mm에서 40mm로 변경' }],
        vendors: [vendor('haneul', '가구', '하늘목가구', 41500000, 33200000, '2026.12.11'), vendor('saek', '도장', '색다른도장', 17800000, 17800000, '2026.12.11'), vendor('bitgil', '전기', '빛길전기', 22600000, 18080000, '2026.12.04'), vendor('bit', '간판', '바른간판', 8900000, 2670000, '2026.12.01')],
        labor: [{ v: 'haneul', prev: 74, adj: 0 }, { v: 'saek', prev: 52, adj: 0 }, { v: 'bitgil', prev: 39, adj: 0 }, { v: 'bit', prev: 4, adj: 0 }],
        workers: [worker('w21', 'haneul', '장석훈', '010-0000-4102', 8, 2), worker('w22', 'haneul', '민규철', '010-0000-4177', 8, 5), worker('w23', 'bitgil', '차현수', '010-0000-4350', 8, 40)],
        advances: [{ id: 'v4', date: '2026.12.09', by: 'noh', use: '주차·상하차비', amount: 180000, state: '정산' }],
        gantt: [gantt('도장', '벽면 마감칠', 'saek', 14, 15, 14, 15), gantt('가구', '바 테이블 설치', 'haneul', 15, 17, 15, 17), gantt('전기', '조명 조정', 'bitgil', 17, 18, 17, 18), gantt('청소', '준공 청소', '', 19, 19, 19, 19)] },
      { id: 'p3', name: '판교 해솔의원 신규 인테리어', short: '해솔의원', img: 'site-clinic', from: '2026.12.07', to: '2027.03.12', progress: 21, contract: 312000000, baseCost: 259584000, roles: ['hq', 'office', 'design'], room: 'r3', manager: 'lee', qrAt: '병원 주출입구 옆, 지하 1층 하역장', wx: ['분당구', '흐림', 1, -6],
        adjustments: [],
        vendors: [vendor('gyeolmok', '목공', '결목공방', 68400000, 6840000, '2026.12.11'), vendor('mulgyeol', '설비', '물결설비', 47200000, 4720000, '2026.12.11'), vendor('bitgil', '전기', '빛길전기', 39100000, 0, '')],
        labor: [{ v: 'gyeolmok', prev: 19, adj: 0 }, { v: 'mulgyeol', prev: 8, adj: 0 }, { v: 'bitgil', prev: 0, adj: 0 }],
        workers: [worker('w31', 'gyeolmok', '엄주원', '010-0000-5218', 7, 48), worker('w32', 'gyeolmok', '피상철', '010-0000-5260', 7, 51), worker('w33', 'mulgyeol', '홍민기', '010-0000-5533', 8, 10)],
        advances: [],
        gantt: [gantt('측량', '벽체 먹매김', '', 14, 15, 14, 15), gantt('목공', '경량 벽체 세우기', 'gyeolmok', 16, 19, 16, 19), gantt('설비', '급배수 위치 잡기', 'mulgyeol', 17, 18, 17, 18)] }
    ];
    var docs = [
      doc('D1', 'NR-2026-1217-03', '발주 품의', '타일 자재 발주 품의', 'p1', 'choi', T, 8420000, { site: 'todo', hq: 'ref' }, { time: hm(11, 18), files: ['타일 견적서.pdf'], lines: [['벽타일', '300×600 무광 96박스'], ['바닥타일', '600×600 38박스'], ['납품 예정', '2026.12.18 오전 8:00']], memo: '화장실 벽·바닥 타일입니다. 18일 오전 시공에 맞춰 들어와야 합니다.', viewers: ['lee'] }),
      doc('D2', 'NR-2026-1216-07', '기성 청구', '목공 2차 기성 청구', 'p1', 'choi', Y, 19200000, { site: 'todo', hq: 'todo', office: 'receive' }, { time: hm(16, 40), files: ['기성 내역서.xlsx', '천장틀 사진.zip'], lines: [['협력업체', '결목공방'], ['청구 회차', '2차(계약의 20%)'], ['지급 예정', '2026.12.24']], memo: '회의실 천장틀과 벽체 하지 작업분입니다. 현장 확인을 마쳤습니다.' }),
      doc('D3', 'NR-2026-1216-05', '실행조정', '설비 배관 증설 실행조정', 'p1', 'noh', Y, 1200000, { site: 'ref', hq: 'todo', design: 'ref' }, { time: hm(14, 5), adj: 'a3', files: ['배관 변경 도면.pdf'], lines: [['변경 전', '34,500,000원'], ['변경 후', '35,700,000원']], memo: '탕비실 배수 위치가 옮겨져 배관이 6m 늘어납니다.', viewers: ['choi', 'seo'] }),
      doc('D4', 'NR-2026-1215-02', '가지급금 정산', '폐기물 운반 가지급금 정산', 'p1', 'park', '2026.12.15', 300000, { site: 'rejected', hq: 'todo', office: 'ref' }, { time: hm(17, 20), rejected: true, done: { hq: '반려' }, at: { hq: '2026.12.16 오후 1:01' }, reason: '운반 영수증이 빠졌습니다', reasonBy: 'lee', lines: [['사용 내용', '1톤 트럭 2회 운반'], ['가지급일', '2026.12.15']], memo: '철거 폐기물 운반비입니다.', viewers: ['jung'] }),
      doc('D5', 'NR-2026-1214-04', '지급 요청', '폐기물 처리비 지급', 'p2', 'noh', '2026.12.14', 1150000, { site: 'ref', hq: 'todo', office: 'receive' }, { time: hm(10, 32), files: ['처리 확인서.pdf'], lines: [['처리량', '2.4톤'], ['지급처', '맑은자원']], memo: '카페 철거분 처리비입니다.', viewers: ['lee', 'jung', 'choi'] }),
      doc('D6', 'NR-2026-1217-01', '공지', '연말 휴무 안내', '', 'jung', T, null, { site: 'receive', hq: 'receive', office: 'todo', design: 'receive' }, { time: hm(9, 5), lines: [['휴무 기간', '2026.12.31~2027.01.03'], ['현장 당직', '공사팀 별도 공지']], memo: '휴무 기간의 현장 출입 계획은 2026.12.24까지 알려 주세요.' }),
      doc('D7', 'NR-2026-1215-06', '설계변경', '유리 파티션 사양 변경', 'p1', 'bae', '2026.12.15', null, { site: 'ref', design: 'todo' }, { time: hm(15, 48), files: ['파티션 상세도.pdf'], lines: [['변경 전', '투명 강화유리 10T'], ['변경 후', '하부 반투명 시트 부착 10T']], memo: '회의실 안쪽이 보이지 않게 해 달라는 요청을 반영했습니다.', viewers: ['noh'] }),
      doc('D8', 'NR-2026-1216-09', '설계 검토', '해솔의원 실시설계 검토', 'p3', 'bae', Y, null, { hq: 'ref', design: 'todo' }, { time: hm(18, 2), files: ['실시설계 2차.pdf'], lines: [['도면', '평면 3장, 천장 2장'], ['검토 기한', '2026.12.21']], memo: '진료실 2 벽 위치 조정안이 들어 있습니다.' }),
      doc('D9', 'NR-2026-1216-02', '보고', '12월 안전교육 이수 보고', '', 'choi', Y, null, { site: 'receive', hq: 'receive', office: 'ref' }, { time: hm(9, 40), files: ['이수자 명단.pdf'], lines: [['교육일', '2026.12.15'], ['이수 인원', '17명']], memo: '미이수자 2명은 2026.12.21에 추가 교육합니다.', viewers: ['noh'] }),
      doc('D10', 'NR-2026-1214-08', '구매 신청', '사무용품 구매 신청', '', 'jung', '2026.12.14', 187000, { office: 'rejected', hq: 'todo' }, { time: hm(13, 15), rejected: true, done: { hq: '반려' }, at: { hq: '2026.12.14 오후 4:10' }, reason: '토너 수량을 다시 확인해 주세요', reasonBy: 'lee', lines: [['품목', '복합기 토너 외 3건']], memo: '1월 사용분입니다.' }),
      doc('D11', 'NR-2026-1215-09', '설계자료', '실내마감표 개정', 'p3', 'seo', '2026.12.15', null, { design: 'rejected', hq: 'todo' }, { time: hm(11, 26), rejected: true, done: { hq: '반려' }, at: { hq: '2026.12.15 오후 3:20' }, reason: '대기실 바닥재 품번이 이전 판과 같습니다', reasonBy: 'lee', lines: [['개정 범위', '대기실·진료실 1·2']], memo: '바닥재와 걸레받이를 바꿨습니다.' }),
      doc('D12', 'NR-2026-1215-01', '자료 공유', '협력업체 단가표 갱신', '', 'lim', '2026.12.15', null, { hq: 'receive', office: 'receive', design: 'receive' }, { time: hm(8, 50), files: ['2026년 12월 단가표.xlsx'], lines: [['갱신 품목', '석고보드·경량철골·타일 31건']], memo: '1월 발주부터 새 단가를 적용합니다.' }),
      doc('D13', 'NR-2026-1216-11', '경비 정산', '12월 현장 식대 정산', 'p2', 'noh', Y, 480000, { hq: 'todo' }, { time: hm(10, 20), files: ['식대 내역.xlsx'], lines: [['사용 기간', '2026.12.01~2026.12.16'], ['식수', '48식(1식 10,000원)']], memo: '모아카페 현장 근로자 점심 식대입니다.' })
    ];
    var rooms = [
      { id: 'r1', type: 'site', name: '서초 라온빌딩 4층 사무실', pid: 'p1', img: 'site-office', members: ['park', 'choi', 'noh', 'lee', 'lim', 'seo', 'bae', 'jung'], unread: 3, msgs: [
        sys('m1', Y, 'ERP에 공사가 등록되어 방이 자동으로 만들어졌습니다'),
        msg('m2', 'noh', Y, hm(17, 35), { text: '내일 오후 2시 발주처 점검 있습니다. 통로 자재 정리 부탁드려요', confirm: ['choi', 'lee', 'lim', 'seo'] }),
        msg('m3', 'choi', T, hm(8, 10), { type: 'photos', files: ['photo-ceiling', 'photo-wiring'], text: '천장틀이랑 배선 현재 상태입니다' }),
        msg('c1', 'erp', T, hm(9, 42), { type: 'card', kind: 'delay', pid: 'p1', g: 1 }),
        msg('m4', 'park', T, hm(9, 50), { text: '분전반은 오늘 오전에 들어왔습니다. 내일부터 타일 들어가도 됩니다', confirm: ['choi', 'noh'] }),
        msg('c2', 'erp', T, hm(11, 20), { type: 'card', kind: 'doc', doc: 'D1' }),
        msg('m6', 'park', T, hm(12, 32), { text: '점검 전에 통로 사진 다시 올리겠습니다', failed: true }),
        msg('m7', 'choi', T, hm(12, 41), { text: '화장실 벽타일 수량이 도면이랑 8장 차이 납니다. 내일 반입 전에 수량 확인 부탁드립니다', preview: '화장실 벽타일 수량 확인 부탁드립니다' })] },
      { id: 'r2', type: 'site', name: '성수 모아카페 리모델링', pid: 'p2', img: 'site-cafe', members: ['park', 'noh', 'choi', 'lee', 'lim'], unread: 0, msgs: [
        sys('m21', '2026.10.19', 'ERP에 공사가 등록되어 방이 자동으로 만들어졌습니다'),
        msg('m22', 'lee', T, hm(10, 14), { text: '준공 청소는 토요일로 확정인가요?' }),
        msg('m23', 'park', T, hm(10, 20), { text: '네, 토요일 오전 9시부터 들어갑니다' }),
        msg('m24', 'noh', T, hm(11, 52), { text: '간판 전기 인입은 월요일 오전으로 잡았어요', confirm: ['park', 'lee'] })] },
      { id: 'r3', type: 'site', name: '판교 해솔의원 신규 인테리어', pid: 'p3', img: 'site-clinic', members: ['park', 'lee', 'seo', 'bae', 'noh', 'lim'], unread: 1, msgs: [
        sys('m31', '2026.12.07', 'ERP에 공사가 등록되어 방이 자동으로 만들어졌습니다'),
        msg('m32', 'seo', T, hm(9, 28), { text: '진료실 2 세면대 위치가 배관이랑 안 맞습니다. 벽을 조금 옮기는 쪽으로 볼게요' }),
        msg('m33', 'bae', T, hm(11, 37), { text: '진료실 벽 위치 10cm 조정안 올렸습니다' })] },
      { id: 'r4', type: 'group', name: '타일·자재 일정 조율', color: '#9C6B12', members: ['park', 'lim', 'choi', 'bae'], unread: 0, msgs: [
        msg('m41', 'park', T, hm(10, 2), { text: '벽타일 금요일 오전 반입 가능한지 확인 부탁드려요' }),
        msg('m42', 'lim', T, hm(10, 45), { text: '네모타일에서 금요일 8시 입고 가능하답니다' })] },
      { id: 'r5', type: 'dept', name: '공사관리팀', color: '#6650A8', members: ['park', 'lee', 'noh'], unread: 2, msgs: [
        msg('m51', 'lee', Y, hm(15, 10), { text: '기성 청구서는 현장 사진을 꼭 붙여 주세요' }),
        msg('m52', 'lee', Y, hm(15, 12), { text: '12월 기성 마감은 24일입니다' })] },
      { id: 'r6', type: 'direct', name: '이하린', img: 'profile-lee', members: ['park', 'lee'], unread: 0, msgs: [
        msg('m61', 'lee', Y, hm(13, 2), { text: '폐기물 운반 정산에 영수증이 없어서 반려했어요' }),
        msg('m62', 'park', Y, hm(13, 20), { text: '네, 영수증 받으면 다시 올릴게요' })] }
    ];
    return {
      code: 'NURI01', name: '누리결디자인', help: '경영지원팀', mail: 'privacy@nurigyeol.example', me: 'park', roles: ['site', 'hq', 'office', 'design'], members: m, projects: projects, docs: docs, rooms: rooms,
      events: [
        { id: 'e1', date: T, from: hm(9), to: hm(9, 30), title: '라온빌딩 안전 조회', kind: 'site', roles: ['site'], place: '4층 현장', pid: 'p1' },
        { id: 'e2', date: T, from: hm(11), to: hm(12), title: '주간 원가 회의', kind: 'office', roles: ['hq', 'office'], place: '본사 2회의실' },
        { id: 'e3', date: T, from: hm(14), to: hm(15), title: '발주처 중간 점검', kind: 'site', roles: ['site', 'hq'], place: '4층 현장', pid: 'p1' },
        { id: 'e4', date: T, from: hm(14, 30), to: hm(15, 30), title: '벽타일 견본 확인', kind: 'vendor', roles: ['site', 'design'], place: '1층 자재 하역장', pid: 'p1' },
        { id: 'e5', date: T, from: hm(15), to: hm(15, 30), title: '가지급금 정산 마감', kind: 'office', roles: ['office'], place: '경영지원팀' },
        { id: 'e6', date: T, from: hm(16), to: hm(17), title: '해솔의원 도면 협의', kind: 'design', roles: ['design'], place: '본사 1회의실', pid: 'p3' },
        { id: 'e7', date: T, from: hm(17), to: hm(17, 30), title: '고요서재 주택 구조 검토', kind: 'design', roles: ['design'], place: '화상 회의' },
        { id: 'e8', date: '2026.12.18', from: hm(8), to: hm(9), title: '벽타일 반입', kind: 'vendor', roles: ['site'], place: '1층 자재 하역장', pid: 'p1' },
        { id: 'e9', date: '2026.12.18', from: hm(13, 30), to: hm(15), title: '모아카페 조명 확인', kind: 'site', roles: ['site', 'design'], place: '모아카페', pid: 'p2' },
        { id: 'e10', date: '2026.12.18', from: hm(10), to: hm(11), title: '협력업체 단가 협의', kind: 'vendor', roles: ['hq', 'office'], place: '본사 2회의실' },
        { id: 'e11', date: '2026.12.19', from: hm(9), to: hm(11), title: '모아카페 준공 청소', kind: 'site', roles: ['site'], place: '모아카페', pid: 'p2' },
        { id: 'e12', date: '2026.12.16', from: hm(14), to: hm(15), title: '배관 변경 협의', kind: 'design', roles: ['site', 'hq', 'design'], place: '4층 현장', pid: 'p1' },
        { id: 'e13', date: '2026.12.15', from: hm(10), to: hm(11, 30), title: '12월 안전교육', kind: 'site', roles: ['site', 'hq'], place: '본사 대회의실' },
        { id: 'e14', date: '2026.12.21', from: hm(10), to: hm(11), title: '간판 전기 인입', kind: 'site', roles: ['site'], place: '모아카페', pid: 'p2' },
        { id: 'e15', date: '2026.12.24', from: hm(17), to: hm(18), title: '12월 기성 마감', kind: 'office', roles: ['hq', 'office', 'site'], place: '공사관리팀' }],
      allday: [{ date: T, title: '천장틀 설치 완료 예정', roles: ['site', 'hq'] }, { date: T, title: '12월 지출 증빙 접수 기간', roles: ['office'] }],
      costs: [
        { id: 'k1', pid: 'p1', date: '2026.12.03', title: '안전용품', items: [{ name: '안전용품', account: '안전관리비', supply: 120000, vat: 12000 }], pay: '공사팀 카드 0937', by: 'choi' },
        { id: 'k2', pid: 'p1', date: '2026.12.09', title: '공구 대여', items: [{ name: '공구 대여', account: '공구비', supply: 350000, vat: 35000 }], pay: '현장 운영 계좌 2280', by: 'park' },
        { id: 'k3', pid: 'p1', date: '2026.12.14', title: '소모품', items: [{ name: '소모품', account: '소모품비', supply: 65000, vat: 6500 }], pay: '현장 법인카드 4821', by: 'choi' },
        { id: 'k4', pid: 'p2', date: '2026.12.11', title: '보양재', items: [{ name: '바닥 보양재', account: '소모품비', supply: 48000, vat: 4800 }], pay: '공사팀 카드 0937', by: 'park' }],
      accounts: ['소모품비', '운반비', '공구비', '안전관리비'], cards: ['현장 법인카드 4821', '공사팀 카드 0937'], banks: ['현장 운영 계좌 2280'],
      diaries: [
        { id: 'd1', pid: 'p1', date: Y, weather: '흐림', temp: 1, today: '회의실 천장틀 설치, 전기 배선 2차 시작 구간 정리', next: '천장틀 마무리, 분전반 설치', materials: [{ kind: '입고', name: '경량철골 러너', qty: '60본' }], note: '발주처 점검 대비 통로 정리 필요', labor: 12, cum: 287, by: 'park' },
        { id: 'd2', pid: 'p1', date: '2026.12.15', weather: '맑음', temp: -2, today: '회의실 천장틀 먹매김과 달대 설치, 냉난방 배관 시작', next: '천장틀 설치', materials: [{ kind: '발주', name: '석고보드 9.5T', qty: '120장' }], note: '', labor: 11, cum: 275, by: 'choi' }],
      draft: null,
      photos: [
        { id: 'f1', pid: 'p1', img: 'photo-ceiling', trade: '목공', title: '회의실 천장틀', date: T, time: hm(8, 10), by: 'choi' },
        { id: 'f2', pid: 'p1', img: 'photo-wiring', trade: '전기', title: '복도 쪽 배선 2차', date: T, time: hm(8, 10), by: 'choi' },
        { id: 'f3', pid: 'p1', img: 'photo-pipe', trade: '설비', title: '냉난방 배관 보온', date: T, time: hm(9, 33), by: 'park' },
        { id: 'f4', pid: 'p1', img: 'photo-board', trade: '자재', title: '석고보드 입고', date: T, time: hm(10, 6), by: 'lim' },
        { id: 'f5', pid: 'p1', img: 'photo-tile', trade: '타일', title: '화장실 방수 마감면', date: T, time: hm(11, 48), by: 'choi' },
        { id: 'f6', pid: 'p1', img: 'photo-waste', trade: '철거', title: '폐기물 반출 전', date: '2026.12.15', time: hm(15, 20), by: 'park' }],
      gallery: [{ img: 'photo-glass', trade: '금속', title: '유리 파티션 실측' }, { img: 'photo-board', trade: '자재', title: '석고보드 적재 위치' }, { img: 'photo-tile', trade: '타일', title: '화장실 벽면 바탕' }, { img: 'photo-waste', trade: '철거', title: '화물 승강기 앞 자루' }],
      files: [{ name: '화장실 타일 나누기도.pdf', size: '2.4MB' }, { name: '분전반 설치 위치도.pdf', size: '1.1MB' }, { name: '12월 3주 작업계획.xlsx', size: '86KB' }],
      shared: [{ name: '12월 3주 작업계획.xlsx', size: '86KB', pid: 'p1', by: 'noh', date: '2026.12.14' }, { name: '4층 평면도 3차.pdf', size: '3.8MB', pid: 'p1', by: 'bae', date: '2026.12.11' }, { name: '준공 점검표.xlsx', size: '54KB', pid: 'p2', by: 'lee', date: '2026.12.16' }, { name: '조명 위치도.pdf', size: '1.6MB', pid: 'p2', by: 'bae', date: '2026.12.10' }, { name: '진료실 벽 조정안.pdf', size: '2.2MB', pid: 'p3', by: 'bae', date: T }],
      tasks: [
        { id: 't1', title: '통로 자재 정리 사진 올리기', from: 'noh', to: 'park', due: T, state: '진행', rid: 'r1', quote: '내일 오후 2시 발주처 점검 있습니다. 통로 자재 정리 부탁드려요' },
        { id: 't2', title: '파티션 유리 실측 일정 확정', from: 'seo', to: 'park', due: '2026.12.18', state: '요청', rid: 'r1', quote: '' },
        { id: 't3', title: '네모타일 입고 시간 확인', from: 'park', to: 'lim', due: T, state: '완료', rid: 'r4', quote: '벽타일 금요일 오전 반입 가능한지 확인 부탁드려요' }],
      alerts: [
        { id: 'n1', kind: 'chat', title: '최민석', text: '화장실 벽타일 수량 확인 부탁드립니다', date: T, time: hm(12, 41), to: '/room/r1', pid: 'p1', read: false },
        { id: 'n2', kind: 'doc', title: '결재 요청', text: '타일 자재 발주 품의 8,420,000원', date: T, time: hm(11, 20), to: '/approval/D1', pid: 'p1', read: false },
        { id: 'n3', kind: 'delay', title: '공정 지연', text: '전기 배선 2차가 1일 늦어졌습니다', date: T, time: hm(9, 42), to: '/project/p1', pid: 'p1', read: false },
        { id: 'n4', kind: 'task', title: '업무 요청', text: '파티션 유리 실측 일정 확정 (기한 12월 18일)', date: Y, time: hm(18, 12), to: '/tasks', pid: 'p1', read: true },
        { id: 'n6', kind: 'doc', title: '결재 요청', text: '목공 2차 기성 청구 19,200,000원', date: Y, time: hm(16, 40), to: '/approval/D2', pid: 'p1', read: true },
        { id: 'n5', kind: 'doc', title: '결재 반려', text: '폐기물 운반 가지급금 정산', date: Y, time: hm(13, 1), to: '/approval/D4', pid: 'p1', read: true }],
      design: {
        jobs: [{ id: 'g1', name: '해솔의원 실시설계', rate: 64, due: '2026.12.28', owner: 'bae' }, { id: 'g2', name: '라온빌딩 변경설계', rate: 90, due: '2026.12.18', owner: 'bae' }, { id: 'g3', name: '연희 고요서재 주택 기본설계', rate: 35, due: '2027.01.15', owner: 'seo' }],
        drawings: [['A-101', '해솔의원 평면도', '2차', 'plan'], ['A-102', '해솔의원 가구 배치도', '2차', 'furn'], ['A-201', '해솔의원 천장도', '2차', 'ceil'], ['A-301', '해솔의원 대기실 입면도', '1차', 'elev'], ['A-302', '해솔의원 진료실 입면도', '1차', 'elev'], ['E-101', '해솔의원 전기 배선도', '1차', 'elec'], ['P-101', '해솔의원 급배수 배관도', '1차', 'elec'], ['A-111', '라온빌딩 4층 평면도', '3차', 'plan'], ['A-211', '라온빌딩 천장도', '3차', 'ceil'], ['A-411', '라온빌딩 파티션 상세도', '2차', 'elev'], ['A-412', '라온빌딩 화장실 타일 나누기도', '2차', 'elev'], ['E-111', '라온빌딩 콘센트 위치도', '3차', 'elec'], ['A-121', '고요서재 주택 1층 평면도', '1차', 'plan'], ['A-122', '고요서재 주택 2층 평면도', '1차', 'furn']].map(function (a, i) { return { id: 'dw' + (i + 1), no: a[0], name: a[1], rev: a[2], kind: a[3], date: ['2026.12.16', '2026.12.14', '2026.12.11'][i % 3], seed: i }; }),
        changes: [{ id: 'h1', title: '진료실 2 벽 위치 10cm 조정', job: '해솔의원', by: 'bae', date: T, before: '벽 중심에서 창까지 2,700', after: '벽 중심에서 창까지 2,600', why: '세면대 배관 위치에 맞춤', kind: 'wall' }, { id: 'h2', title: '회의실 유리 파티션 사양 변경', job: '라온빌딩', by: 'bae', date: '2026.12.15', before: '투명 강화유리 10T', after: '하부 반투명 시트 부착 10T', why: '회의실 안쪽 시선 차단', kind: 'glass', img: 'mat-glass', doc: 'D7' }],
        reviews: [{ id: 'q1', title: '화장실 벽타일 나누기', by: 'choi', due: '2026.12.18', text: '실측 폭이 도면보다 24mm 넓습니다. 줄눈을 조정할지 봐 주세요.', done: false }, { id: 'q2', title: '대기실 간접조명 높이', by: 'lee', due: '2026.12.21', text: '냉난방 배관과 80mm 겹칩니다.', done: false }, { id: 'q3', title: '서재 책장 하중 검토', by: 'seo', due: '2026.12.22', text: '2층 바닥 보강 필요 여부를 확인해 주세요.', done: false }],
        materials: [{ name: '벽타일 300×600 무광', use: '라온빌딩 화장실', img: 'mat-tile' }, { name: '오크·월넛·애쉬 무늬목', use: '고요서재 책장', img: 'mat-wood' }, { name: '비닐 바닥재·카펫 타일', use: '해솔의원 대기실', img: 'mat-floor' }, { name: '투명·반투명 유리', use: '라온빌딩 파티션', img: 'mat-glass' }, { name: '벽 도장 웜그레이', use: '해솔의원 복도', color: '#CFC9BF' }, { name: '벽 도장 세이지', use: '해솔의원 진료실', color: '#B4BFAE' }, { name: '문틀 도장 차콜', use: '라온빌딩 회의실', color: '#4A4C50' }, { name: '실내마감표 2차', use: '해솔의원', file: 'xlsx' }, { name: '마감 시공 상세 모음', use: '고요서재', file: 'pdf' }]
      }
    };
  }

  function dodam() {
    var m = {
      park: { id: 'park', role: 'site', name: '박도현', team: '협력', pos: '대리', img: 'profile-park', phone: '010-0000-1182' },
      cho: { id: 'cho', role: 'site', name: '조은별', team: '공사부', pos: '과장', color: '#3E6B8A', phone: '010-0000-9014' },
      kwak: { id: 'kwak', role: 'site', name: '곽진우', team: '공사부', pos: '대리', color: '#7A5A3A', phone: '010-0000-9152' }
    };
    return {
      code: 'DODAM02', name: '도담결건설', help: '공사부', mail: 'privacy@dodamgyeol.example', me: 'park', roles: ['site'], members: m,
      projects: [
        { id: 'b1', name: '마포 새빛학원 5층', short: '새빛학원', color: '#4C6A58', from: '2026.11.16', to: '2027.01.29', progress: 45, contract: 228000000, baseCost: 199728000, roles: ['site'], room: 's1', manager: 'cho', qrAt: '5층 화물 승강기 앞, 1층 관리실 옆', wx: ['마포구', '맑음', 3, -4], adjustments: [],
          vendors: [vendor('arae', '목공', '아래목공', 52000000, 20800000, '2026.12.10'), vendor('hyeon', '전기', '현빛전설', 27500000, 8250000, '2026.12.10')], labor: [{ v: 'arae', prev: 63, adj: 0 }, { v: 'hyeon', prev: 22, adj: 0 }],
          workers: [worker('x1', 'arae', '구본일', '010-0000-6110', 7, 20), worker('x2', 'arae', '맹주호', '010-0000-6135', 7, 24)], advances: [],
          gantt: [gantt('목공', '강의실 벽체', 'arae', 14, 18, 14, 18), gantt('전기', '강의실 배선', 'hyeon', 16, 19, 16, 19)] },
        { id: 'b2', name: '일산 온결약국', short: '온결약국', color: '#6A5580', from: '2026.11.23', to: '2026.12.28', progress: 73, contract: 74000000, baseCost: 65934000, roles: ['site'], room: 's2', manager: 'kwak', qrAt: '약국 뒷문 안쪽', wx: ['일산동구', '흐림', 2, -5], adjustments: [],
          vendors: [vendor('ogyeol', '가구', '오결가구', 19800000, 9900000, '2026.12.08')], labor: [{ v: 'ogyeol', prev: 18, adj: 0 }], workers: [worker('x3', 'ogyeol', '탁동현', '010-0000-6240', 8, 12)], advances: [],
          gantt: [gantt('가구', '조제대 설치', 'ogyeol', 16, 18, 16, 18), gantt('청소', '입주 청소', '', 19, 19, 19, 19)] }],
      docs: [
        doc('S1', 'DD-2026-1217-01', '발주 품의', '강의실 방음재 발주 품의', 'b1', 'kwak', T, 3960000, { site: 'todo' }, { time: hm(10, 25), files: ['방음재 견적서.pdf'], lines: [['품목', '흡음 보드 50T 88장'], ['납품 예정', '2026.12.21']], memo: '강의실 3곳 벽체용입니다.' }),
        doc('S2', 'DD-2026-1215-03', '지급 요청', '약국 간판 선금 지급', 'b2', 'cho', '2026.12.15', 1320000, { site: 'ref' }, { time: hm(16, 8), lines: [['지급처', '온빛사인']], memo: '계약금의 30%입니다.', viewers: ['kwak'] }),
        doc('S3', 'DD-2026-1216-02', '공지', '협력사 현장 출입 안내', '', 'cho', Y, null, { site: 'receive' }, { time: hm(9, 15), lines: [['적용일', '2026.12.21']], memo: '5층 출입은 화물 승강기만 이용합니다.' })],
      rooms: [
        { id: 's1', type: 'site', name: '마포 새빛학원 5층', pid: 'b1', color: '#4C6A58', members: ['park', 'cho', 'kwak'], unread: 1, msgs: [sys('y1', '2026.11.16', 'ERP에 공사가 등록되어 방이 자동으로 만들어졌습니다'), msg('y2', 'kwak', T, hm(11, 8), { text: '강의실 2 벽체는 내일 오전에 끝납니다' })] },
        { id: 's2', type: 'site', name: '일산 온결약국', pid: 'b2', color: '#6A5580', members: ['park', 'cho', 'kwak'], unread: 0, msgs: [sys('y3', '2026.11.23', 'ERP에 공사가 등록되어 방이 자동으로 만들어졌습니다'), msg('y4', 'cho', Y, hm(17, 44), { text: '조제대 상판 색상 확정됐습니다' })] },
        { id: 's3', type: 'dept', name: '공사부', color: '#3F5F9E', members: ['park', 'cho', 'kwak'], unread: 0, msgs: [msg('y5', 'cho', Y, hm(14, 30), { text: '주간 보고는 금요일 오전까지 부탁합니다' })] },
        { id: 's4', type: 'group', name: '새빛학원 방음 검토', color: '#8A5140', members: ['park', 'kwak', 'cho'], unread: 0, msgs: [msg('y6', 'kwak', Y, hm(11, 20), { text: '흡음 보드 두께는 50T로 정리했습니다' })] },
        { id: 's5', type: 'direct', name: '조은별', color: '#3E6B8A', members: ['park', 'cho'], unread: 0, msgs: [msg('y7', 'cho', Y, hm(10, 3), { text: '출입 명단에 대리님 이름 넣어 두었습니다' })] }],
      events: [{ id: 'z1', date: T, from: hm(10), to: hm(11), title: '새빛학원 벽체 확인', kind: 'site', roles: ['site'], place: '5층 강의실', pid: 'b1' }, { id: 'z2', date: T, from: hm(15), to: hm(16), title: '약국 조제대 설치 점검', kind: 'vendor', roles: ['site'], place: '온결약국', pid: 'b2' }],
      allday: [], costs: [{ id: 'k9', pid: 'b1', date: '2026.12.10', title: '보양재', items: [{ name: '승강기 보양재', account: '소모품비', supply: 54000, vat: 5400 }], pay: '협력사 카드 6604', by: 'park' }],
      accounts: ['소모품비', '운반비', '공구비', '안전관리비'], cards: ['협력사 카드 6604'], banks: ['새빛 현장 계좌 7715'],
      diaries: [], draft: null, photos: [], gallery: [{ img: 'photo-board', trade: '자재', title: '석고보드 적재' }, { img: 'photo-ceiling', trade: '목공', title: '강의실 천장틀' }],
      files: [{ name: '강의실 벽체 상세도.pdf', size: '1.9MB' }], shared: [{ name: '5층 평면도.pdf', size: '2.7MB', pid: 'b1', by: 'cho', date: '2026.12.10' }],
      tasks: [{ id: 'u1', title: '출입 명단 확인', from: 'cho', to: 'park', due: '2026.12.18', state: '요청', rid: 's1', quote: '' }],
      alerts: [{ id: 'o1', kind: 'doc', title: '결재 요청', text: '강의실 방음재 발주 품의 3,960,000원', date: T, time: hm(10, 26), to: '/approval/S1', pid: 'b1', read: false }], design: null
    };
  }

  window.GS_SEED = function () {
    return {
      v: 2, clock: hm(12, 50), seq: 100,
      session: { in: true, keep: true, bio: true, user: 'dohyun.park', company: 'NURI01', role: 'site', deleted: false },
      push: { chat: true, doc: true, delay: true, task: true, attend: true },
      app: { version: '1.0.2' }, qrWorkers: {},
      errors: [{ co: 'NURI01', date: T, time: hm(12, 32), msg: '메시지 전송 실패: 연결 시간 초과', where: '서초 라온빌딩 4층 사무실' }],
      companies: { NURI01: nuri(), DODAM02: dodam() }
    };
  };
  // 파일 미리 보기. 이름마다 그 파일에 들어 있을 내용을 둔다(r: 오른쪽 맞춤 열)
  var CREW = [['최민석', '공사팀', '이수']]; nuri().projects.forEach(function (p) { p.workers.forEach(function (w) { CREW.push([w.name, p.vendors.find(function (v) { return v.id === w.v; }).name, '이수']); }); });
  window.GS_FILES = {
    '타일 견적서': { head: ['품목', '수량', '단가', '금액'], r: [1, 2, 3], rows: [['벽타일 300×600 무광', '96박스', '52,000', '4,992,000'], ['바닥타일 600×600', '38박스', '71,000', '2,698,000'], ['운반·하차', '1식', '730,000', '730,000']], foot: ['합계', '', '', '8,420,000'] },
    '방음재 견적서': { head: ['품목', '수량', '단가', '금액'], r: [1, 2, 3], rows: [['흡음 보드 50T', '88장', '45,000', '3,960,000']], foot: ['합계', '', '', '3,960,000'] },
    '기성 내역서': { head: ['작업', '진행', '청구 금액'], r: [1, 2], rows: [['회의실 천장틀', '설치 중', '11,400,000'], ['벽체 하지', '완료', '7,800,000']], foot: ['2차 청구', '', '19,200,000'] },
    '식대 내역': { head: ['기간', '식수', '금액'], r: [1, 2], rows: [['2026.12.01~12.05', '16식', '160,000'], ['2026.12.07~12.12', '18식', '180,000'], ['2026.12.14~12.16', '14식', '140,000']], foot: ['합계', '48식', '480,000'] },
    '천장틀 사진': { photos: ['photo-ceiling'] },
    '배관 변경 도면': { plan: 'elec', seed: 4 }, '파티션 상세도': { plan: 'glass' }, '실시설계 2차': { plan: 'plan', seed: 0 }, '화장실 타일 나누기도': { plan: 'elev', seed: 10 }, '분전반 설치 위치도': { plan: 'elec', seed: 11 }, '4층 평면도 3차': { plan: 'plan', seed: 7 }, '조명 위치도': { plan: 'ceil', seed: 9 }, '진료실 벽 조정안': { plan: 'plan', seed: 5, mark: 'after' }, '5층 평면도': { plan: 'plan', seed: 13 }, '강의실 벽체 상세도': { plan: 'elev', seed: 3 },
    '처리 확인서': { head: ['항목', '내용'], rows: [['배출 현장', '성수 모아카페'], ['폐기물', '건설 혼합 폐기물'], ['처리량', '2.4톤'], ['처리 업체', '맑은자원'], ['처리비', '1,150,000원']] },
    '운반 영수증': { head: ['항목', '내용'], rows: [['사용 내용', '1톤 트럭 운반 2회'], ['사용일', '2026.12.15'], ['1회 요금', '150,000원'], ['받은 금액', '300,000원']] },
    '이수자 명단': { head: ['이름', '소속', '결과'], rows: CREW, foot: ['이수 ' + CREW.length + '명', '', ''] },
    '2026년 12월 단가표': { note: '31건 중 6건', head: ['품목', '규격', '단가(원)'], r: [2], rows: [['석고보드', '9.5T 900×1800', '4,300'], ['석고보드 방수', '9.5T 900×1800', '6,900'], ['경량철골 러너', '64형 3m', '3,800'], ['경량철골 스터드', '64형 3m', '4,600'], ['벽타일 무광', '300×600 박스', '52,000'], ['바닥타일', '600×600 박스', '71,000']] },
    '12월 3주 작업계획': { head: ['공종', '작업', '기간'], rows: [['목공', '천장틀 설치', '12.14~12.17'], ['전기', '배선 2차', '12.14~12.16'], ['설비', '냉난방 배관', '12.15~12.18'], ['타일', '화장실 벽타일', '12.18~12.19'], ['금속', '유리 파티션 실측', '12.19']] },
    '준공 점검표': { head: ['점검 항목', '담당', '상태'], rows: [['벽면 마감칠', '색다른도장', '완료'], ['바 테이블 수평', '하늘목가구', '확인 중'], ['조명 밝기·방향', '빛길전기', '점검 전'], ['간판 점등', '바른간판', '점검 전'], ['바닥 보양재 제거', '직영', '점검 전'], ['준공 청소', '직영', '점검 전']] },
    '실내마감표 2차': { head: ['실', '바닥', '벽', '걸레받이'], rows: [['대기실', '비닐 바닥재', '도장 웜그레이', '목재 80'], ['복도', '비닐 바닥재', '도장 웜그레이', '목재 80'], ['진료실 1', '비닐 바닥재', '도장 세이지', '비닐 60'], ['진료실 2', '비닐 바닥재', '도장 세이지', '비닐 60']] },
    '마감 시공 상세 모음': { head: ['쪽', '상세', '축척'], rows: [['1', '서재 책장 옆판과 벽 만나는 곳', '1:5'], ['2', '책장 아래 걸레받이', '1:5'], ['3', '무늬목 모서리 마감', '1:2'], ['4', '창틀 아래 마감', '1:5']] },
    '사무용품 구매 신청': { head: ['품목', '수량'], r: [1], rows: [['복합기 토너 검정', '2개'], ['복합기 토너 컬러', '1세트'], ['A4 용지', '5상자'], ['도면 보관 파일', '10개']] }
  };
  window.GS_FILES['실내마감표 개정'] = window.GS_FILES['실내마감표 2차'];
  window.GS_TODAY = T;
})();
