/* 코어앤칩 시연 데이터 — 배너·기획전·상품·주문 샘플을 이 파일 한 곳에서 채운다(R22).
   모든 이름·모델·가격은 가상이다. 날짜는 접속일 기준 상대 날짜로 계산한다. */
(function () {
  'use strict';
  var IMG = 'assets/img/';

  function daysAgo(n) {
    var d = new Date(); d.setHours(10, 0, 0, 0); d.setDate(d.getDate() - n); return d;
  }

  var categories = [
    { slug: 'notebook', name: '노트북', img: 'p-nb-ultra14', heroAlt: '은색 14인치 노바텍 울트라 14 노트북',
      intro: '가벼운 울트라북부터 고성능 게이밍·크리에이터 노트북까지, 사양을 비교하고 오늘 출발로 받아 보세요. 메모리·저장장치 업그레이드 상담은 고객센터에서 도와드립니다.',
      subs: ['울트라북', '게이밍', '크리에이터', '2in1', '리퍼'],
      facets: [['maker', '제조사'], ['cpu', 'CPU'], ['mem', '메모리'], ['screen', '화면 크기']] },
    { slug: 'desktop', name: '데스크톱', img: 'p-dt-tower', heroAlt: '유리 옆판의 검정 스텔라 타워 데스크톱',
      intro: '사무용 완제품 PC와 게이밍 타워, 책상 위 공간을 아끼는 미니PC를 한곳에 모았습니다. 원하는 부품으로 직접 맞추려면 조립PC 견적을 이용하세요.',
      subs: ['사무용', '게이밍', '미니PC', '조립PC'],
      facets: [['maker', '제조사'], ['use', '용도'], ['mem', '메모리']] },
    { slug: 'monitor', name: '모니터', img: 'p-mon-27', heroAlt: '얇은 베젤의 하이렌 27인치 QHD 모니터',
      intro: '문서 작업용 24인치부터 몰입감 있는 34인치 울트라와이드까지. 해상도·주사율·패널을 나란히 비교하고 설치 배송으로 받아 보세요.',
      subs: ['24인치', '27인치', '울트라와이드', '고주사율'],
      facets: [['maker', '제조사'], ['screen', '화면 크기'], ['hz', '주사율']] },
    { slug: 'parts', name: 'PC부품', img: 'p-gpu', heroAlt: '팬 세 개가 달린 노바텍 그래픽카드',
      intro: 'CPU·그래픽카드·메모리·SSD를 규격별로 찾아보세요. 소켓·메모리 규격·파워 용량이 맞는지 한 번에 확인하려면 조립PC 견적이 편합니다.',
      subs: ['CPU', '그래픽카드', '메모리', 'SSD'], builderLink: true,
      facets: [['maker', '제조사'], ['part', '부품 종류']] },
    { slug: 'keyboard-mouse', name: '키보드·마우스', img: 'p-kb-mech', heroAlt: '흰색과 회색 키캡의 오르빗 기계식 키보드',
      intro: '타건감이 다른 기계식 키보드와 손에 맞는 무선 마우스를 골라 보세요. 축 종류와 연결 방식으로 걸러 볼 수 있습니다.',
      subs: ['기계식', '무선', '마우스'],
      facets: [['maker', '제조사'], ['conn', '연결 방식']] },
    { slug: 'accessories', name: '주변기기', img: 'p-hub', heroAlt: '알루미늄 USB-C 도킹 허브',
      intro: '노트북 단자를 늘려 주는 도킹 허브, 통화와 게임에 맞춘 헤드셋, 자주 찾는 케이블을 모았습니다.',
      subs: ['헤드셋', '허브·독', '케이블'],
      facets: [['maker', '제조사'], ['kind', '종류']] }
  ];

  // 하위 분류 첫 화면 소개(제목·사진·소개가 상위 분류와 다르게 보이도록)
  var subIntro = {
    '울트라북': ['p-nb-ultra14', '1kg대 가벼운 본체와 긴 배터리. 출장·강의실을 오가는 날에 맞춘 14인치 노트북입니다.'],
    '게이밍': ['p-nb-gaming16', '240Hz 화면과 외장 그래픽을 넣은 게이밍 노트북입니다. 키보드 백라이트와 팬 소음을 단계별로 조절합니다.'],
    '크리에이터': ['p-nb-creator15', '색 정확도를 맞춘 OLED 화면과 넉넉한 메모리로 영상·사진 작업을 한 대로 끝냅니다.'],
    '2in1': ['p-nb-creator15', '화면을 접어 태블릿처럼 쓰고 펜으로 바로 메모하는 터치 노트북입니다.'],
    '리퍼': ['p-nb-ultra14', '검수를 마친 리퍼 노트북을 새 제품보다 낮은 가격에. 보증은 1년 무상 수리입니다.'],
    'desktop:게이밍': ['p-dt-tower', '고사양 그래픽카드와 수랭 쿨러를 넣은 게이밍 타워입니다. 부품을 직접 고르려면 조립PC 견적을 이용하세요.'],
    '사무용': ['p-dt-tower', '문서·화상회의에 충분한 사양의 조용한 사무용 데스크톱입니다.'],
    '미니PC': ['p-dt-mini', '손바닥만 한 본체를 모니터 뒤에 달아 책상 위 공간을 아끼는 미니PC입니다.'],
    '24인치': ['p-mon-27', '문서·사무 작업에 맞는 24인치 FHD 모니터입니다. 두 대를 나란히 두기 좋습니다.'],
    '27인치': ['p-mon-27', '게임과 작업을 함께 하는 27인치 QHD 모니터입니다.'],
    '울트라와이드': ['p-mon-34uw', '창 두 개를 나란히 띄우는 34인치 곡면 울트라와이드 모니터입니다.'],
    '고주사율': ['p-mon-34uw', '144Hz 이상으로 화면 움직임이 부드러운 게임용 모니터를 모았습니다.'],
    'CPU': ['p-cpu', '소켓(AX5·LX17)과 코어 수로 비교해 보세요. 메인보드와 맞는지는 조립PC 견적에서 자동으로 확인합니다.'],
    '그래픽카드': ['p-gpu', '게임 해상도와 파워 용량에 맞춰 그래픽카드를 고르세요. 권장 파워를 함께 표시합니다.'],
    '메모리': ['p-ram', 'DDR4·DDR5 규격과 용량별 메모리입니다. 메인보드 규격을 먼저 확인하세요.'],
    'SSD': ['p-ssd', '부팅과 게임 로딩을 빠르게 하는 NVMe SSD입니다.'],
    '기계식': ['p-kb-mech', '축 종류에 따라 타건감이 다른 기계식 키보드입니다. 품절된 축은 재입고 알림을 받을 수 있습니다.'],
    '무선': ['p-kb-mech', '선 없이 깔끔한 책상을 위한 무선 키보드입니다.'],
    '마우스': ['p-mouse', '손 크기와 쥐는 방식에 맞춘 무선 마우스입니다.'],
    '헤드셋': ['p-headset', '통화와 게임에 맞춘 헤드셋입니다.'],
    '허브·독': ['p-hub', '노트북 하나로 모니터·랜·USB를 연결하는 도킹 허브입니다.'],
    '케이블': ['p-hub', '허브와 함께 쓰는 USB-C 연결 제품입니다.']
  };

  // 브랜드 첫 화면(제목·소개·대표 상품)
  var brands = [
    { slug: 'novatech', name: '노바텍', hero: 'nb-1401', intro: '가벼운 울트라북과 트리플팬 그래픽카드를 만드는 브랜드입니다. 노트북은 2년 무상 수리, 그래픽카드는 3년 보증입니다.' },
    { slug: 'hiren', name: '하이렌', hero: 'mon-2701', intro: '고주사율 모니터와 게이밍 노트북을 만드는 브랜드입니다. 모니터는 무결점 교환 기준을 따로 둡니다.' },
    { slug: 'stella', name: '스텔라', hero: 'dt-2101', intro: '타워 데스크톱과 크리에이터 노트북, 파워·케이스를 만드는 브랜드입니다. 데스크톱은 설치 배송으로 받습니다.' },
    { slug: 'orbit', name: '오르빗', hero: 'km-4101', intro: '기계식 키보드·무선 마우스와 미니PC를 만드는 브랜드입니다. 키보드는 축 종류별로 고를 수 있습니다.' },
    { slug: 'kion', name: '키온', hero: 'ac-5201', intro: 'SSD·메모리와 USB-C 허브를 만드는 브랜드입니다. 저장장치는 5년 보증입니다.' },
    { slug: 'cncpc', name: '코어앤칩 PC', house: true, intro: '코어앤칩 물류센터에서 직접 조립하고 24시간 동작 검수를 마친 뒤 보내는 PC입니다. 추천 구성에서 부품을 바꿔 나만의 견적으로 만들 수 있습니다.' }
  ];

  // 옵션: { name, values:[{v, add, soldout}] }
  var products = [
    { id: 'nb-1401', cat: 'notebook', sub: '울트라북', maker: '노바텍', name: '노바텍 울트라 14 R5 · 16GB · 512GB', img: 'p-nb-ultra14',
      price: 1289000, was: 1349000, rating: 4.5, reviews: 19, qna: 4, stock: 23, code: '440127',
      short: '1.19kg 알루미늄 본체에 최대 17시간 배터리. 출장과 강의실을 오가는 날에 맞춘 14인치 울트라북입니다.',
      bullets: ['R5 8코어 프로세서', '16GB LPDDR5 메모리', '512GB NVMe SSD', '14인치 2.8K 120Hz'],
      specs: { cpu: 'R5', mem: '16GB', screen: '14인치' },
      table: [['CPU', 'R5 8코어 (최대 4.6GHz)'], ['메모리', '16GB LPDDR5'], ['저장장치', '512GB NVMe SSD'], ['화면', '14인치 2880×1800, 120Hz'], ['무게', '1.19kg'], ['배터리', '72Wh, 최대 17시간'], ['단자', 'USB-C 2개, USB-A 1개, HDMI'], ['보증', '2년 무상 수리']],
      options: [{ name: '저장장치', values: [{ v: '512GB', add: 0 }, { v: '1TB', add: 149000 }] }, { name: '색상', values: [{ v: '실버', add: 0 }, { v: '스페이스 그레이', add: 0 }] }] },
    { id: 'nb-1402', cat: 'notebook', sub: '울트라북', maker: '노바텍', name: '노바텍 울트라 14 R7 · 32GB · 1TB', img: 'p-nb-ultra14',
      price: 1689000, rating: 4.6, reviews: 11, qna: 3, stock: 9, code: '440128',
      short: '같은 14인치 본체에 R7 프로세서와 32GB 메모리를 넣어 사진 보정·코딩 작업까지 여유 있게 처리합니다.',
      bullets: ['R7 12코어 프로세서', '32GB LPDDR5 메모리', '1TB NVMe SSD', '14인치 2.8K 120Hz'],
      specs: { cpu: 'R7', mem: '32GB', screen: '14인치' },
      table: [['CPU', 'R7 12코어 (최대 5.1GHz)'], ['메모리', '32GB LPDDR5'], ['저장장치', '1TB NVMe SSD'], ['화면', '14인치 2880×1800, 120Hz'], ['무게', '1.21kg'], ['배터리', '72Wh, 최대 15시간'], ['단자', 'USB-C 2개, USB-A 1개, HDMI'], ['보증', '2년 무상 수리']],
      options: [{ name: '색상', values: [{ v: '실버', add: 0 }, { v: '스페이스 그레이', add: 0 }] }] },
    { id: 'nb-1601', cat: 'notebook', sub: '게이밍', maker: '하이렌', name: '하이렌 게이밍 16 R7 · 16GB · 1TB', img: 'p-nb-gaming16',
      price: 1849000, was: 1990000, rating: 4.3, reviews: 14, qna: 5, stock: 6, code: '440311',
      short: '16인치 240Hz 화면과 8GB 그래픽으로 최신 게임을 높은 옵션에서. 키보드 빨간 백라이트는 단계별로 끌 수 있습니다.',
      bullets: ['R7 12코어 프로세서', '그래픽 8GB (140W)', '16GB DDR5 (최대 64GB)', '16인치 QHD+ 240Hz'],
      specs: { cpu: 'R7', mem: '16GB', screen: '16인치' },
      table: [['CPU', 'R7 12코어 (최대 5.1GHz)'], ['그래픽', '외장 8GB, 최대 140W'], ['메모리', '16GB DDR5 5600MHz'], ['저장장치', '1TB NVMe SSD'], ['화면', '16인치 2560×1600, 240Hz'], ['무게', '2.45kg'], ['배터리', '90Wh'], ['단자', 'USB-C 2개, USB-A 2개, HDMI 2.1, 유선 랜'], ['보증', '2년 무상 수리']],
      options: [{ name: '메모리', values: [{ v: '16GB', add: 0 }, { v: '32GB', add: 189000, soldout: true }] }] },
    { id: 'nb-1602', cat: 'notebook', sub: '게이밍', maker: '하이렌', name: '하이렌 게이밍 16 R9 · 32GB · 2TB', img: 'p-nb-gaming16',
      price: 2459000, rating: 4.4, reviews: 7, qna: 2, stock: 0, code: '440312',
      short: '최상위 R9 프로세서와 2TB 저장장치 구성. 다음 입고는 1월 둘째 주 예정입니다.',
      bullets: ['R9 16코어 프로세서', '그래픽 12GB (175W)', '32GB DDR5', '16인치 QHD+ 240Hz'],
      specs: { cpu: 'R9', mem: '32GB', screen: '16인치' },
      table: [['CPU', 'R9 16코어 (최대 5.4GHz)'], ['그래픽', '외장 12GB, 최대 175W'], ['메모리', '32GB DDR5 5600MHz'], ['저장장치', '2TB NVMe SSD'], ['화면', '16인치 2560×1600, 240Hz'], ['무게', '2.52kg'], ['배터리', '90Wh'], ['단자', 'USB-C 2개, USB-A 2개, HDMI 2.1, 유선 랜'], ['보증', '2년 무상 수리']],
      options: [] },
    { id: 'nb-1501', cat: 'notebook', sub: '크리에이터', tags: ['2in1'], maker: '스텔라', name: '스텔라 크리에이터 15 R7 · 32GB · 1TB', img: 'p-nb-creator15',
      price: 2149000, rating: 4.2, reviews: 9, qna: 3, stock: 14, code: '440520',
      short: '색 정확도를 맞춘 15인치 OLED와 전용 펜. 화면을 360도 접어 태블릿처럼 쓰며 영상 편집과 일러스트 작업을 한 대로 끝냅니다.',
      bullets: ['R7 12코어 프로세서', '32GB LPDDR5X', '1TB NVMe SSD', '15인치 OLED 터치 + 펜'],
      specs: { cpu: 'R7', mem: '32GB', screen: '15인치' },
      table: [['CPU', 'R7 12코어 (최대 5.1GHz)'], ['메모리', '32GB LPDDR5X'], ['저장장치', '1TB NVMe SSD'], ['화면', '15인치 OLED 3200×2000, 터치'], ['무게', '1.68kg'], ['배터리', '80Wh, 최대 13시간'], ['단자', 'USB-C 3개, SD 카드, HDMI'], ['보증', '2년 무상 수리']],
      options: [{ name: '색상', values: [{ v: '스페이스 그레이', add: 0 }] }] },

    { id: 'nb-1409', cat: 'notebook', sub: '리퍼', maker: '노바텍', name: '노바텍 울트라 14 R5 · 16GB · 512GB 리퍼(A급)', img: 'p-nb-ultra14',
      price: 989000, rating: 4.3, reviews: 3, qna: 1, stock: 4, code: '440190',
      short: '전시·단순 변심 반품 제품을 검수해 배터리 상태 90% 이상만 판매합니다. 외관에 작은 사용 흔적이 있을 수 있습니다.',
      bullets: ['R5 8코어 프로세서', '16GB LPDDR5 메모리', '512GB NVMe SSD', '리퍼 보증 1년'],
      specs: { cpu: 'R5', mem: '16GB', screen: '14인치' },
      table: [['CPU', 'R5 8코어 (최대 4.6GHz)'], ['메모리', '16GB LPDDR5'], ['저장장치', '512GB NVMe SSD'], ['화면', '14인치 2880×1800, 120Hz'], ['상태', 'A급 (배터리 90% 이상)'], ['구성품', '본체, 65W 충전기'], ['보증', '1년 무상 수리']],
      options: [] },
    { id: 'dt-2101', cat: 'desktop', sub: '게이밍', maker: '스텔라', name: '스텔라 타워 G7 게이밍 데스크톱', img: 'p-dt-tower',
      price: 1974000, rating: 4.5, reviews: 12, qna: 4, stock: 5, code: '510044',
      short: '유리 옆판 미들타워에 8GB 그래픽과 750W 파워. 조립·점검을 마친 상태로 설치 배송됩니다.',
      bullets: ['R7 8코어 프로세서', '그래픽 8GB', '32GB DDR5', '1TB NVMe SSD + 750W 파워'],
      specs: { use: '게이밍', mem: '32GB' },
      table: [['CPU', 'R7 8코어'], ['그래픽', '외장 8GB'], ['메모리', '32GB DDR5'], ['저장장치', '1TB NVMe SSD'], ['파워', '750W 80+ 골드'], ['케이스', '미들타워, 강화유리'], ['운영체제', '미포함'], ['보증', '3년 방문 수리']],
      options: [{ name: '운영체제', values: [{ v: '미포함', add: 0 }, { v: '설치 포함', add: 179000 }] }] },
    { id: 'dt-2102', cat: 'desktop', sub: '사무용', maker: '스텔라', name: '스텔라 타워 S5 사무용 데스크톱', img: 'p-dt-tower',
      price: 868000, rating: 4.1, reviews: 6, qna: 2, stock: 31, code: '510045',
      short: '문서·화상회의에 맞춘 조용한 사무용 타워. 내장 그래픽으로 모니터 3대까지 연결됩니다.',
      bullets: ['R5 6코어 프로세서', '내장 그래픽', '16GB DDR5', '512GB NVMe SSD'],
      specs: { use: '사무용', mem: '16GB' },
      table: [['CPU', 'R5 6코어'], ['그래픽', '내장'], ['메모리', '16GB DDR5'], ['저장장치', '512GB NVMe SSD'], ['파워', '500W 80+ 브론즈'], ['케이스', '미들타워'], ['운영체제', '설치 포함'], ['보증', '3년 방문 수리']],
      options: [] },
    { id: 'dt-2201', cat: 'desktop', sub: '미니PC', maker: '오르빗', name: '오르빗 큐브 미니PC N5 · 16GB · 512GB', img: 'p-dt-mini',
      price: 549000, was: 619000, rating: 4.3, reviews: 16, qna: 3, stock: 18, code: '520301',
      short: '손바닥만 한 알루미늄 본체를 모니터 뒤에 달아 쓰는 미니PC. 소음이 적어 거실 미디어 PC로도 좋습니다.',
      bullets: ['N5 4코어 저전력 프로세서', '16GB DDR5', '512GB NVMe SSD', 'USB-C·HDMI 2개'],
      specs: { use: '미니PC', mem: '16GB' },
      table: [['CPU', 'N5 4코어'], ['메모리', '16GB DDR5'], ['저장장치', '512GB NVMe SSD'], ['크기', '117×112×51mm'], ['무게', '0.52kg'], ['단자', 'USB-C 1개, USB-A 4개, HDMI 2개'], ['운영체제', '설치 포함'], ['보증', '1년 무상 수리']],
      options: [{ name: '메모리', values: [{ v: '16GB', add: 0 }, { v: '32GB', add: 89000 }] }] },
    { id: 'dt-2202', cat: 'desktop', sub: '미니PC', maker: '오르빗', name: '오르빗 큐브 미니PC N3 · 8GB · 256GB', img: 'p-dt-mini',
      price: 329000, rating: 3.9, reviews: 5, qna: 2, stock: 27, code: '520302',
      short: '키오스크·매장 계산대용으로 많이 찾는 기본 구성 미니PC입니다.',
      bullets: ['N3 4코어 저전력 프로세서', '8GB DDR4', '256GB SSD', 'HDMI 2개'],
      specs: { use: '미니PC', mem: '8GB' },
      table: [['CPU', 'N3 4코어'], ['메모리', '8GB DDR4'], ['저장장치', '256GB SSD'], ['크기', '117×112×51mm'], ['무게', '0.49kg'], ['단자', 'USB-A 4개, HDMI 2개'], ['운영체제', '미포함'], ['보증', '1년 무상 수리']],
      options: [] },

    { id: 'mon-2701', cat: 'monitor', sub: '27인치', tags: ['고주사율'], maker: '하이렌', name: '하이렌 27 QHD 165Hz 모니터', img: 'p-mon-27',
      price: 389000, was: 429000, rating: 4.6, reviews: 18, qna: 5, stock: 42, code: '610210',
      short: '27인치 QHD IPS 패널에 165Hz. 높이·회전 조절 받침대를 기본으로 넣었습니다.',
      bullets: ['27인치 2560×1440 IPS', '165Hz, 1ms', 'sRGB 99%', '높이·회전 조절 받침대'],
      specs: { screen: '27인치', hz: '165Hz' },
      table: [['화면', '27인치 IPS'], ['해상도', '2560×1440'], ['주사율', '165Hz'], ['응답속도', '1ms (GtG)'], ['색 영역', 'sRGB 99%'], ['단자', 'HDMI 2개, DP 1개, USB-C 65W'], ['받침대', '높이 130mm·회전·피벗'], ['보증', '3년, 무결점 30일']],
      options: [{ name: '받침대', values: [{ v: '기본 받침대', add: 0 }, { v: '모니터암 포함', add: 39000 }] }] },
    { id: 'mon-2702', cat: 'monitor', sub: '24인치', maker: '하이렌', name: '하이렌 24 FHD 100Hz 사무용 모니터', img: 'p-mon-27',
      price: 149000, rating: 4.0, reviews: 10, qna: 2, stock: 64, code: '610118',
      short: '문서 작업용 24인치. 눈부심 방지 패널과 블루라이트 줄임 모드를 갖췄습니다.',
      bullets: ['24인치 1920×1080 IPS', '100Hz', '눈부심 방지', 'VESA 100 규격'],
      specs: { screen: '24인치', hz: '100Hz' },
      table: [['화면', '24인치 IPS'], ['해상도', '1920×1080'], ['주사율', '100Hz'], ['응답속도', '5ms'], ['색 영역', 'sRGB 95%'], ['단자', 'HDMI 1개, DP 1개'], ['받침대', '기울기 조절'], ['보증', '3년']],
      options: [] },
    { id: 'mon-3401', cat: 'monitor', sub: '울트라와이드', tags: ['고주사율'], maker: '하이렌', name: '하이렌 34 커브드 울트라와이드 모니터', img: 'p-mon-34uw',
      price: 679000, was: 759000, rating: 4.4, reviews: 8, qna: 3, stock: 7, code: '610340',
      short: '1500R 곡률 34인치 화면에 창 두 개를 나란히. 영상 편집 타임라인이 한 번에 들어옵니다.',
      bullets: ['34인치 3440×1440 VA', '144Hz', '1500R 곡면', 'USB-C 90W 충전'],
      specs: { screen: '34인치', hz: '144Hz' },
      table: [['화면', '34인치 VA, 1500R'], ['해상도', '3440×1440'], ['주사율', '144Hz'], ['응답속도', '1ms (MPRT)'], ['색 영역', 'DCI-P3 90%'], ['단자', 'HDMI 2개, DP 1개, USB-C 90W'], ['받침대', '높이·기울기'], ['보증', '3년']],
      options: [] },

    { id: 'pt-3101', cat: 'parts', sub: '그래픽카드', maker: '노바텍', name: '노바텍 그래픽카드 8GB 트리플팬', img: 'p-gpu',
      price: 489000, rating: 4.3, reviews: 13, qna: 4, stock: 11, code: '710801',
      short: 'QHD 게임에 맞춘 8GB 그래픽카드. 팬 세 개가 저부하에서는 멈춰 조용합니다.',
      bullets: ['8GB GDDR6', '부스트 2,535MHz', '소비전력 200W', '길이 285mm'],
      specs: { part: '그래픽카드' },
      table: [['메모리', '8GB GDDR6'], ['클럭', '부스트 2,535MHz'], ['소비전력', '200W (권장 파워 600W)'], ['출력', 'HDMI 1개, DP 3개'], ['길이', '285mm'], ['보조전원', '8핀 1개'], ['보증', '3년']],
      options: [] },
    { id: 'pt-3102', cat: 'parts', sub: '그래픽카드', maker: '노바텍', name: '노바텍 그래픽카드 16GB 트리플팬 OC', img: 'p-gpu',
      price: 1129000, rating: 4.5, reviews: 6, qna: 2, stock: 3, code: '710802',
      short: '4K 게임과 영상 인코딩까지 여유 있는 16GB 상위 모델입니다.',
      bullets: ['16GB GDDR6X', '부스트 2,610MHz', '소비전력 320W', '길이 336mm'],
      specs: { part: '그래픽카드' },
      table: [['메모리', '16GB GDDR6X'], ['클럭', '부스트 2,610MHz'], ['소비전력', '320W (권장 파워 850W)'], ['출력', 'HDMI 1개, DP 3개'], ['길이', '336mm'], ['보조전원', '16핀 1개'], ['보증', '3년']],
      options: [] },
    { id: 'pt-3201', cat: 'parts', sub: 'CPU', maker: '오르빗', name: '오르빗 R7 8700 프로세서 (AX5)', img: 'p-cpu',
      price: 398000, rating: 4.6, reviews: 15, qna: 3, stock: 22, code: '720087',
      short: '8코어 16스레드, AX5 소켓. 게임과 작업을 함께 하는 PC에 가장 많이 고르는 구성입니다.',
      bullets: ['8코어 16스레드', '최대 5.0GHz', '소켓 AX5 · DDR5', 'TDP 105W'],
      specs: { part: 'CPU' },
      table: [['코어', '8코어 16스레드'], ['클럭', '기본 4.2GHz, 최대 5.0GHz'], ['소켓', 'AX5'], ['메모리', 'DDR5 지원'], ['TDP', '105W'], ['쿨러', '별매'], ['보증', '3년']],
      options: [] },
    { id: 'pt-3202', cat: 'parts', sub: 'CPU', maker: '스텔라', name: '스텔라 X5 14600 프로세서 (LX17)', img: 'p-cpu',
      price: 312000, rating: 4.2, reviews: 8, qna: 2, stock: 15, code: '720146',
      short: 'LX17 소켓 14코어 프로세서. DDR4·DDR5 메인보드 모두에 쓸 수 있습니다.',
      bullets: ['14코어 20스레드', '최대 5.3GHz', '소켓 LX17 · DDR4/DDR5', 'TDP 125W'],
      specs: { part: 'CPU' },
      table: [['코어', '14코어 20스레드'], ['클럭', '최대 5.3GHz'], ['소켓', 'LX17'], ['메모리', 'DDR4·DDR5 지원'], ['TDP', '125W'], ['쿨러', '별매'], ['보증', '3년']],
      options: [] },
    { id: 'pt-3301', cat: 'parts', sub: 'SSD', maker: '키온', name: '키온 NVMe SSD 1TB 방열판형', img: 'p-ssd',
      price: 119000, was: 134000, rating: 4.5, reviews: 17, qna: 4, stock: 88, code: '730010',
      short: '읽기 7,000MB/s급 M.2 SSD. 얇은 방열판이 붙어 있어 노트북에는 방열판을 떼고 장착합니다.',
      bullets: ['M.2 2280 NVMe', '읽기 7,000MB/s', '쓰기 6,300MB/s', '5년 보증'],
      specs: { part: 'SSD' },
      table: [['규격', 'M.2 2280 NVMe'], ['용량', '1TB'], ['읽기', '7,000MB/s'], ['쓰기', '6,300MB/s'], ['방열판', '탈착형'], ['보증', '5년 또는 600TBW']],
      options: [{ name: '용량', values: [{ v: '1TB', add: 0 }, { v: '2TB', add: 96000 }] }] },
    { id: 'pt-3401', cat: 'parts', sub: '메모리', maker: '키온', name: '키온 DDR5 32GB (16GB×2) 5600', img: 'p-ram',
      price: 136000, rating: 4.4, reviews: 9, qna: 2, stock: 40, code: '740532',
      short: '방열판 일체형 DDR5 듀얼 채널 세트. 메인보드에서 프로필만 켜면 5600MHz로 동작합니다.',
      bullets: ['DDR5 5600MHz', '16GB × 2', 'CL36', '방열판 일체형'],
      specs: { part: '메모리' },
      table: [['규격', 'DDR5 UDIMM'], ['용량', '32GB (16GB×2)'], ['속도', '5600MHz'], ['지연', 'CL36'], ['전압', '1.25V'], ['보증', '평생 제한 보증']],
      options: [] },

    { id: 'km-4101', cat: 'keyboard-mouse', sub: '기계식', maker: '오르빗', name: '오르빗 텐키리스 기계식 키보드 저소음 적축', img: 'p-kb-mech',
      price: 109000, rating: 4.4, reviews: 12, qna: 3, stock: 26, code: '810087',
      short: '숫자패드를 뺀 87키 배열. 저소음 적축이라 사무실에서도 부담이 적습니다.',
      bullets: ['87키 텐키리스', '저소음 적축', '유선 USB-C', 'PBT 키캡'],
      specs: { conn: '유선' },
      table: [['배열', '87키 텐키리스'], ['스위치', '저소음 적축'], ['연결', '유선 USB-C'], ['키캡', 'PBT 이중사출'], ['무게', '0.86kg'], ['보증', '1년']],
      options: [{ name: '스위치', values: [{ v: '저소음 적축', add: 0 }, { v: '갈축', add: 0 }, { v: '청축', add: 0, soldout: true }] }] },
    { id: 'km-4102', cat: 'keyboard-mouse', sub: '무선', maker: '오르빗', name: '오르빗 텐키리스 무선 기계식 키보드', img: 'p-kb-mech',
      price: 149000, rating: 4.2, reviews: 7, qna: 2, stock: 12, code: '810088',
      short: '블루투스 3대와 2.4GHz 수신기를 전환해 쓰는 무선 모델입니다.',
      bullets: ['87키 텐키리스', '저소음 적축', '블루투스·2.4GHz·유선', '배터리 4,000mAh'],
      specs: { conn: '무선' },
      table: [['배열', '87키 텐키리스'], ['스위치', '저소음 적축'], ['연결', '블루투스 5.1, 2.4GHz, 유선'], ['배터리', '4,000mAh'], ['무게', '0.92kg'], ['보증', '1년']],
      options: [] },
    { id: 'km-4201', cat: 'keyboard-mouse', sub: '마우스', maker: '오르빗', name: '오르빗 에르고 무선 마우스', img: 'p-mouse',
      price: 47900, rating: 4.1, reviews: 11, qna: 2, stock: 73, code: '820015',
      short: '손바닥을 받쳐 주는 곡선형 무선 마우스. 한 번 충전으로 70일 정도 씁니다.',
      bullets: ['무선 2.4GHz·블루투스', 'DPI 800~4000', '충전식 USB-C', '무게 99g'],
      specs: { conn: '무선' },
      table: [['연결', '2.4GHz, 블루투스'], ['감도', '800~4000 DPI'], ['버튼', '6개'], ['배터리', '충전식, 최대 70일'], ['무게', '99g'], ['보증', '1년']],
      options: [{ name: '색상', values: [{ v: '그라파이트', add: 0 }, { v: '라이트 그레이', add: 0 }] }] },

    { id: 'ac-5101', cat: 'accessories', sub: '헤드셋', maker: '키온', name: '키온 게이밍 헤드셋 붐마이크', img: 'p-headset',
      price: 89000, was: 99000, rating: 4.0, reviews: 9, qna: 3, stock: 35, code: '910301',
      short: '분리형 붐마이크와 메모리폼 이어쿠션. 화상회의와 게임에 모두 씁니다.',
      bullets: ['50mm 드라이버', '분리형 붐마이크', '3.5mm·USB 겸용', '무게 290g'],
      specs: { kind: '헤드셋' },
      table: [['드라이버', '50mm'], ['마이크', '분리형 단일지향'], ['연결', '3.5mm, USB 사운드카드'], ['무게', '290g'], ['보증', '1년']],
      options: [] },
    { id: 'ac-5201', cat: 'accessories', sub: '허브·독', maker: '키온', name: '키온 USB-C 8in1 도킹 허브', img: 'p-hub',
      price: 69900, rating: 4.3, reviews: 14, qna: 4, stock: 51, code: '920081',
      short: 'HDMI 4K·유선 랜·SD 카드까지 8개 단자를 한 번에 늘립니다. 100W 충전 통과.',
      bullets: ['HDMI 4K 60Hz', 'USB-A 3개 · USB-C 1개', '기가비트 랜 · SD', 'PD 100W 통과'],
      specs: { kind: '허브·독' },
      table: [['단자', 'HDMI, USB-A 3개, USB-C, 랜, SD, microSD'], ['영상', '4K 60Hz'], ['충전', 'PD 100W 통과'], ['케이블', '20cm 일체형'], ['보증', '1년']],
      options: [] },
    { id: 'ac-5202', cat: 'accessories', sub: '케이블', maker: '키온', name: '키온 USB-C 5in1 허브 미니', img: 'p-hub',
      price: 32900, rating: 3.8, reviews: 4, qna: 2, stock: 0, code: '920082',
      short: '가방에 넣기 좋은 5in1 소형 허브. 재입고 알림을 신청하면 입고 즉시 알려 드립니다.',
      bullets: ['HDMI 4K 30Hz', 'USB-A 3개', 'PD 60W 통과', '무게 48g'],
      specs: { kind: '허브·독' },
      table: [['단자', 'HDMI, USB-A 3개, USB-C(PD)'], ['영상', '4K 30Hz'], ['충전', 'PD 60W 통과'], ['무게', '48g'], ['보증', '1년']],
      options: [] }
  ];
  products.forEach(function (p) { p.imgSrc = IMG + p.img + '.webp'; });

  var banners = [
    { id: 'new-semester', kicker: '기획전', title: '새 학기 노트북 기획전', sub: '가벼운 울트라북부터 크리에이터 노트북까지. 기획전 상품은 무이자 할부 최대 12개월, 파우치를 함께 드립니다.',
      img: 'hero-new-semester', imgAlt: '창가 책상에서 노트북으로 공부하는 학생의 손', link: '#/event/new-semester', cta: '기획전 보기',
      period: '2026.12.15 – 2027.01.31', benefits: ['기획전 노트북 무이자 할부 최대 12개월', '노트북 파우치 증정(선착순 300명)', '메모리·SSD 업그레이드 공임 무료'],
      items: ['nb-1401', 'nb-1402', 'nb-1501', 'nb-1601', 'nb-1602', 'ac-5201', 'km-4201'] },
    { id: 'gaming-week', kicker: '특가', title: '게이밍 장비 특가 — 모니터·키보드·헤드셋 최대 12% 할인, 이번 주 일요일까지', sub: '게이밍 노트북과 울트라와이드 모니터, 헤드셋을 한 번에 맞추세요. 일요일 자정까지 적용됩니다.',
      img: 'hero-gaming', imgAlt: '울트라와이드 모니터와 키보드·헤드셋이 놓인 게이밍 책상', link: '#/event/gaming-week', cta: '특가 상품 보기',
      period: '2026.12.21 – 2026.12.27', benefits: ['게이밍 모니터 최대 12% 할인', '헤드셋 구매 시 거치대 증정', '5만 원 이상 무료 배송'],
      items: ['nb-1601', 'mon-3401', 'mon-2701', 'km-4101', 'ac-5101', 'pt-3101'] }
  ];

  var deals = [
    { pid: 'nb-1601', cat: 'notebook', label: '노트북 특가', text: '게이밍 16 R7 모델 141,000원 할인', intro: '게이밍·울트라북 노트북을 이번 주 일요일까지 할인합니다. 특가 수량이 끝나면 정상가로 돌아갑니다.' },
    { pid: 'dt-2201', cat: 'desktop', label: '데스크톱 특가', text: '큐브 미니PC N5, 이번 주만 549,000원', intro: '모니터 뒤에 다는 미니PC와 사무용 데스크톱 특가입니다. 데스크톱은 설치 배송으로 받습니다.' },
    { pid: 'mon-3401', cat: 'monitor', label: '모니터 특가', text: '34인치 울트라와이드 80,000원 할인', intro: '울트라와이드·QHD 모니터 특가입니다. 27인치 이상은 설치 배송과 포장재 회수가 포함됩니다.' },
    { pid: 'ac-5201', cat: 'accessories', label: '주변기기 특가', text: '도킹 허브 2개 이상 구매 시 배송비 무료', intro: '도킹 허브·헤드셋 특가입니다. 허브 2개 이상 담으면 배송비가 무료입니다.' }
  ];

  var reviewPool = [
    [5, '가볍고 키감이 생각보다 좋아요', '강의실 들고 다니기 편하고 배터리가 하루 종일 갑니다. 화면 밝기도 충분해요.'],
    [4, '배송이 빨랐습니다', '13:00쯤 주문했는데 다음 날 오전에 받았어요. 포장도 꼼꼼했습니다.'],
    [5, '설치 기사님이 친절했어요', '받침대 높이까지 맞춰 주시고 케이블 정리도 해 주셨습니다.'],
    [3, '팬 소리가 조금 있어요', '무거운 작업에서는 팬이 확실히 돕니다. 평소 문서 작업 때는 조용해요.'],
    [4, '가격 대비 만족', '비슷한 사양 중에 제일 저렴해서 샀는데 지금까지 문제 없습니다.'],
    [5, '색감이 정확해요', '사진 보정용으로 샀는데 기존 모니터보다 색 차이가 훨씬 적네요.'],
    [4, '조립 상태 깔끔', '선 정리가 잘 되어 있고 첫 부팅까지 바로 됐습니다. 옆판 유리가 생각보다 두꺼워요.'],
    [2, '박스 모서리가 찌그러져 왔어요', '제품 이상은 없었는데 상자가 눌려 와서 아쉬웠습니다. 고객센터 응대는 빨랐어요.'],
    [5, '두 번째 구매입니다', '회사용으로 하나 더 샀어요. 같은 제품이라 세팅이 금방 끝났습니다.'],
    [4, '받침대 조절이 편해요', '높이와 회전이 부드럽게 되고 흔들림이 거의 없습니다.'],
    [3, '설명서가 조금 부족', '기능은 다 좋은데 처음 설정 방법은 영상 찾아보고 했어요.'],
    [5, '무선 연결이 안정적', '블루투스로 노트북 두 대를 번갈아 쓰는데 끊김이 없어요.'],
    [4, '발열 관리 괜찮아요', '게임 두 시간 해도 키보드 위쪽만 따뜻한 정도입니다.'],
    [5, '교환이 빨랐어요', '불량 화소가 있어 교환 신청했는데 사흘 만에 새 제품이 왔습니다.'],
    [4, '디자인이 깔끔', '책상에 올려 두니 정리된 느낌이 나요. 단자 위치도 편합니다.'],
    [5, '업그레이드 상담 도움됐어요', '메모리 추가 문의했더니 맞는 규격을 정확히 알려 주셨어요.'],
    [3, '무게는 조금 있어요', '성능은 만족하는데 매일 들고 다니기엔 살짝 무겁네요.'],
    [4, '조용해서 좋습니다', '저소음 축이라 밤에 써도 가족이 깨지 않아요.'],
    [5, '설정 없이 바로 인식', '꽂자마자 모니터와 랜이 잡혀서 회의 준비가 빨라졌습니다.']
  ];
  var reviewers = ['박*현', '이*준', '최*아', '정*우', '강*희', '윤*서', '임*호', '한*린', '오*진', '서*민', '신*영', '권*솔', '황*태', '송*나', '조*율', '배*은', '노*혁', '유*담', '문*경'];

  var qnaPool = [
    ['상품', '메모리를 나중에 늘릴 수 있나요?', '온보드 메모리라 추가 장착은 어렵습니다. 처음부터 필요한 용량으로 고르시길 권해 드립니다.'],
    ['배송', '오늘 주문하면 언제 받을 수 있나요?', '평일 14:00 전 주문은 당일 출발하며, 수도권은 보통 다음 날 받으실 수 있습니다.'],
    ['상품', '모니터암 VESA 규격이 맞나요?', 'VESA 100×100 규격을 지원합니다.'],
    ['교환/반품', '단순 변심 반품 비용은 얼마인가요?', '왕복 배송비 6,000원이 발생하며 설치 상품은 별도 안내드립니다.'],
    ['상품', '정품 운영체제 설치가 되어 있나요?', null],
    ['배송', '설치 배송 날짜를 지정할 수 있나요?', '주문 후 설치 기사님이 전화로 방문 일정을 맞춰 드립니다.'],
    ['상품', '노트북 화면이 터치되나요?', null]
  ];
  var askers = ['jh***', 'so***', 'mi***', 'dk***', 'ye***', 'hw***', 'ta***'];

  // 샘플 주문(김서윤). days: 접속일로부터 며칠 전
  var orders = [
    { no: 'C2612200081', days: 3, status: '결제완료', pay: '신용카드(일시불)', ship: 3000,
      items: [{ pid: 'km-4201', opt: '그라파이트', qty: 1, price: 47900 }] },
    { no: 'C2612180417', days: 5, status: '배송준비', pay: '신용카드(3개월 무이자)', ship: 0,
      items: [{ pid: 'mon-2701', opt: '기본 받침대', qty: 1, price: 389000 }] },
    { no: 'C2612150233', days: 8, status: '배송중', pay: '간편결제', ship: 0, courier: '한빛택배 5512-3307-8841',
      items: [{ pid: 'km-4101', opt: '저소음 적축', qty: 1, price: 109000 }, { pid: 'ac-5101', opt: '', qty: 1, price: 89000 }] },
    { no: 'C2612091108', days: 14, status: '배송완료', pay: '신용카드(6개월 무이자)', ship: 0,
      items: [{ pid: 'nb-1401', opt: '512GB · 실버', qty: 1, price: 1289000 }, { pid: 'ac-5201', opt: '', qty: 1, price: 69900 }] },
    { no: 'C2611270356', days: 26, status: '배송완료', pay: '계좌이체', ship: 3000,
      items: [{ pid: 'pt-3301', opt: '1TB', qty: 2, price: 119000 }] },
    { no: 'C2608110925', days: 134, status: '구매확정', pay: '신용카드(일시불)', ship: 0,
      items: [{ pid: 'dt-2201', opt: '16GB', qty: 1, price: 549000 }] }
  ];

  var notices = [
    { id: 'n8', cat: '배송', title: '설 연휴 배송 안내 (2027.02.05 – 2027.02.09)', date: 2, pin: true,
      body: ['설 연휴 동안 택배사 휴무로 배송이 늦어질 수 있습니다.', '2027.02.04 14:00까지 결제 완료된 주문은 연휴 전에 출발합니다. 이후 주문은 2027.02.10부터 차례로 출발합니다.', '설치 배송과 출장 서비스는 2027.02.05 – 2027.02.09 쉬며, 접수는 24시간 받습니다.'] },
    { id: 'n7', cat: '배송', title: '평일 14:00 전 주문 시 오늘 출발 기준 안내', date: 6,
      body: ['평일 14:00 전에 결제를 마친 재고 상품은 당일 출고됩니다.', '설치 배송 상품, 예약 상품, 조립PC는 대상에서 빠집니다. 상품 상세의 배송 방법에서 "오늘 출발" 표시를 확인해 주세요.'] },
    { id: 'n6', cat: '서비스', title: '조립PC 견적 호환성 확인 기능이 추가되었습니다', date: 9,
      body: ['조립PC 견적에서 CPU 소켓, 메모리 규격, 파워 용량을 자동으로 확인합니다.', '맞지 않는 조합은 견적 요약에 경고로 표시되며, 저장한 견적은 마이페이지 견적함에서 다시 열 수 있습니다.'] },
    { id: 'n5', cat: '교환/반품', title: '교환·반품 접수 방법 안내', date: 13,
      body: ['마이페이지 > 주문조회에서 주문을 열고 [반품 신청] 또는 [교환 신청]을 누릅니다.', '사유와 수거 방법을 고르면 신청이 접수되고, 접수 번호로 진행 상태를 확인할 수 있습니다.', '설치 상품은 기사 방문 후 회수됩니다.'] },
    { id: 'n4', cat: '서비스', title: '출장 설치 서비스 지역 확대 (경기 남부)', date: 20,
      body: ['2026.12.01부터 수원·용인·화성 지역도 출장 설치를 신청할 수 있습니다.', '출장·AS 메뉴에서 희망 날짜와 시간대를 고르면 기사님이 전화로 확인해 드립니다.'] },
    { id: 'n3', cat: '이벤트', title: '새 학기 노트북 기획전 파우치 증정 안내', date: 24,
      body: ['기획전 기간 중 노트북 구매 고객께 노트북 파우치를 드립니다(선착순 300명).', '파우치는 노트북과 함께 출고되며 색상은 무작위입니다.'] },
    { id: 'n2', cat: '시스템', title: '2026.12.30 새벽 시스템 점검 안내', date: 31,
      body: ['2026.12.30 02:00 – 05:00 결제 시스템 점검으로 주문이 잠시 중단됩니다.', '점검 시간에도 상품 조회와 장바구니 담기는 할 수 있습니다.'] },
    { id: 'n1', cat: '시스템', title: '개인정보처리방침 개정 안내', date: 45,
      body: ['개인정보 보관 기간과 위탁 업체 목록이 바뀌었습니다.', '바뀐 내용은 고객센터 > 공지사항의 첨부 문서에서 확인할 수 있습니다.'] }
  ];

  var faqs = [
    ['주문/결제', '주문 후 결제 수단을 바꿀 수 있나요?', '결제완료 상태에서는 주문을 취소한 뒤 다시 주문해 주셔야 합니다. 배송준비 이후에는 고객센터로 문의해 주세요.'],
    ['배송', '오늘 출발 상품은 어떻게 확인하나요?', '상품 상세의 배송 방법에서 "오늘 출발" 카드가 선택 가능하면 평일 14:00 전 결제 시 당일 출고됩니다.'],
    ['취소/반품/교환', '배송준비 상태의 주문도 취소할 수 있나요?', '네. 마이페이지 주문 상세에서 [취소 신청]을 누르면 출고 전까지 바로 취소 요청됩니다.'],
    ['취소/반품/교환', '반품 수거는 어떻게 하나요?', '반품 신청 시 "택배 수거"를 고르면 2~3일 안에 택배 기사가 방문합니다. 직접 보내실 때는 안내된 주소로 보내 주세요.'],
    ['조립PC', '조립PC 견적은 저장해 둘 수 있나요?', '견적 화면에서 [견적 저장]을 누르면 마이페이지 견적함에 저장되고, 장바구니에 바로 담을 수도 있습니다.'],
    ['출장·AS', '출장 서비스 비용은 얼마인가요?', '설치는 1회 25,000원, 점검은 무료, 수리는 부품비와 공임이 별도입니다. 보증 기간 안의 제품 불량은 무상입니다.'],
    ['출장·AS', 'AS 진행 상황은 어디서 보나요?', '출장·AS > AS 현황 조회에서 접수 번호를 입력하거나, 로그인 상태라면 내 접수 목록에서 바로 볼 수 있습니다.'],
    ['회원', '비밀번호를 잊어버렸어요', '로그인 화면의 [비밀번호 찾기]에서 가입한 휴대폰 번호로 인증한 뒤 새 비밀번호를 정할 수 있습니다.']
  ];

  var asSamples = [
    { no: 'AS2612110042', days: 12, kind: '수리', product: '노바텍 울트라 14', symptom: '충전 단자가 헐거워 충전이 끊김', stage: 2, tech: '정민수 기사', eta: 3, addr: '서울 강남구 테헤란로 302, 7층', slot: '오후 (13:00–18:00)' },
    { no: 'AS2611300017', days: 23, kind: '설치', product: '하이렌 27 QHD 모니터', symptom: '모니터암 설치 요청', stage: 3, tech: '김도윤 기사', eta: -20, addr: '서울 강남구 테헤란로 302, 7층', slot: '오전 (09:00–12:00)' }
  ];
  var asStages = ['접수', '입고·방문 예정', '점검·수리', '출고·방문 완료'];

  // 조립PC 견적 부품
  var builder = {
    steps: [
      { key: 'cpu', label: 'CPU', icon: 'microchip' },
      { key: 'board', label: '메인보드', icon: 'computer' },
      { key: 'ram', label: '메모리', icon: 'memory' },
      { key: 'gpu', label: '그래픽카드', icon: 'screen' },
      { key: 'ssd', label: 'SSD', icon: 'hdd' },
      { key: 'psu', label: '파워', icon: 'plug' },
      { key: 'case', label: '케이스', icon: 'box' }
    ],
    parts: {
      cpu: [
        { id: 'c1', name: '오르빗 R7 8700', spec: '8코어 16스레드 · 소켓 AX5 · DDR5', socket: 'AX5', mem: ['DDR5'], watt: 105, price: 398000, img: 'p-cpu', pid: 'pt-3201' },
        { id: 'c2', name: '오르빗 R5 7600', spec: '6코어 12스레드 · 소켓 AX5 · DDR5', socket: 'AX5', mem: ['DDR5'], watt: 65, price: 241000, img: 'p-cpu' },
        { id: 'c3', name: '스텔라 X5 14600', spec: '14코어 20스레드 · 소켓 LX17 · DDR4/DDR5', socket: 'LX17', mem: ['DDR4', 'DDR5'], watt: 125, price: 312000, img: 'p-cpu', pid: 'pt-3202' }
      ],
      board: [
        { id: 'b1', name: '하이렌 B650 AX5 메인보드', spec: '소켓 AX5 · DDR5 4슬롯 · M.2 2개', socket: 'AX5', memType: 'DDR5', watt: 30, price: 219000 },
        { id: 'b2', name: '하이렌 B760 LX17 메인보드', spec: '소켓 LX17 · DDR5 4슬롯 · M.2 3개', socket: 'LX17', memType: 'DDR5', watt: 30, price: 198000 },
        { id: 'b3', name: '노바텍 H610 LX17 메인보드', spec: '소켓 LX17 · DDR4 2슬롯 · M.2 1개', socket: 'LX17', memType: 'DDR4', watt: 25, price: 109000 }
      ],
      ram: [
        { id: 'r1', name: '키온 DDR5 32GB (16GB×2) 5600', spec: 'DDR5 · 5600MHz · CL36', memType: 'DDR5', watt: 10, price: 136000, img: 'p-ram', pid: 'pt-3401' },
        { id: 'r2', name: '키온 DDR5 64GB (32GB×2) 6000', spec: 'DDR5 · 6000MHz · CL30', memType: 'DDR5', watt: 12, price: 259000, img: 'p-ram' },
        { id: 'r3', name: '키온 DDR4 16GB (8GB×2) 3200', spec: 'DDR4 · 3200MHz · CL16', memType: 'DDR4', watt: 6, price: 52900, img: 'p-ram' }
      ],
      gpu: [
        { id: 'g0', name: '내장 그래픽 사용', spec: '외장 그래픽카드 없이 CPU 내장 그래픽', watt: 0, price: 0, icon: 'screen' },
        { id: 'g1', name: '노바텍 그래픽카드 8GB 트리플팬', spec: '8GB GDDR6 · 소비전력 200W', watt: 200, price: 489000, img: 'p-gpu', pid: 'pt-3101' },
        { id: 'g2', name: '노바텍 그래픽카드 16GB 트리플팬 OC', spec: '16GB GDDR6X · 소비전력 320W', watt: 320, price: 1129000, img: 'p-gpu', pid: 'pt-3102' }
      ],
      ssd: [
        { id: 's1', name: '키온 NVMe SSD 1TB 방열판형', spec: 'M.2 NVMe · 읽기 7,000MB/s', watt: 7, price: 119000, img: 'p-ssd', pid: 'pt-3301' },
        { id: 's2', name: '키온 NVMe SSD 2TB 방열판형', spec: 'M.2 NVMe · 읽기 7,000MB/s', watt: 8, price: 215000, img: 'p-ssd' },
        { id: 's3', name: '키온 NVMe SSD 512GB', spec: 'M.2 NVMe · 읽기 3,500MB/s', watt: 5, price: 64900, img: 'p-ssd' }
      ],
      psu: [
        { id: 'p1', name: '스텔라 500W 80+ 브론즈', spec: '정격 500W · 팬 120mm', cap: 500, watt: 0, price: 62900 },
        { id: 'p2', name: '스텔라 750W 80+ 골드 풀모듈러', spec: '정격 750W · 풀모듈러', cap: 750, watt: 0, price: 128000 },
        { id: 'p3', name: '스텔라 1000W 80+ 골드 풀모듈러', spec: '정격 1000W · 16핀 케이블 포함', cap: 1000, watt: 0, price: 219000 }
      ],
      'case': [
        { id: 'k1', name: '스텔라 미들타워 강화유리 케이스', spec: '그래픽카드 최대 360mm · 팬 4개', watt: 0, price: 89000 },
        { id: 'k2', name: '스텔라 미니타워 메시 케이스', spec: '그래픽카드 최대 300mm · 팬 2개', watt: 0, price: 59900 }
      ]
    },
    presets: [
      { key: 'office', name: '사무용', desc: '문서·화상회의, 조용한 구성', pick: { cpu: 'c2', board: 'b1', ram: 'r1', gpu: 'g0', ssd: 's3', psu: 'p1', 'case': 'k2' } },
      { key: 'gaming', name: '게이밍', desc: 'QHD 게임 높은 옵션', pick: { cpu: 'c1', board: 'b1', ram: 'r1', gpu: 'g1', ssd: 's1', psu: 'p2', 'case': 'k1' } },
      { key: 'video', name: '영상 편집', desc: '4K 편집·인코딩', pick: { cpu: 'c3', board: 'b2', ram: 'r2', gpu: 'g2', ssd: 's2', psu: 'p3', 'case': 'k1' } }
    ]
  };

  window.CNC_DATA = {
    daysAgo: daysAgo, categories: categories, subIntro: subIntro, brands: brands, products: products, banners: banners, deals: deals,
    reviewPool: reviewPool, reviewers: reviewers, qnaPool: qnaPool, askers: askers,
    orders: orders, notices: notices, faqs: faqs, asSamples: asSamples, asStages: asStages, builder: builder,
    user: { id: 'seoyun.kim', pw: 'demo1234!', name: '김서윤', grade: '일반', phone: '010-4728-1935',
      address: { label: '집', name: '김서윤', phone: '010-4728-1935', zip: '06236', line1: '서울 강남구 테헤란로 302', line2: '7층 (역삼동)' },
      addressBook: [
        { label: '집', name: '김서윤', phone: '010-4728-1935', zip: '06236', line1: '서울 강남구 테헤란로 302', line2: '7층 (역삼동)' },
        { label: '회사', name: '김서윤', phone: '010-4728-1935', zip: '04524', line1: '서울 중구 세종대로 136', line2: '11층 코어랩' },
        { label: '부모님 댁', name: '김정호', phone: '010-2290-6614', zip: '48058', line1: '부산 해운대구 센텀중앙로 79', line2: '1203동 1502호' }
      ], points: 12480 }
  };
})();
