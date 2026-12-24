(function () {
  var U = window.UI;
  var ACCTS = [
    { key: 'admin', file: 'admin.html', id: 'hq.handoyun', name: '본사 관리자 한도윤', sub: '누리외식 통합관리 · 전 매장', ic: 'building' },
    { key: 'pos', file: 'index.html', id: 'ss.counter', name: '성수점 계산대', sub: '매장 POS · 성수점', ic: 'receipt' },
    { key: 'kds', file: 'kds.html', id: 'ss.kitchen', name: '성수점 주방', sub: '주방 화면 · 성수점', ic: 'utensils' }
  ];
  var PW = 'demo1234';
  var next = new URLSearchParams(location.search).get('next') || '';
  if (!/^(index|kds|admin)\.html(#.*)?$/.test(next)) next = '';
  var cur = ACCTS.filter(function (a) { return next.indexOf(a.file) === 0; })[0] || ACCTS[0];
  var list = document.getElementById('accts'), idI = document.getElementById('lg-id'), pwI = document.getElementById('lg-pw');
  list.setAttribute('role', 'radiogroup');
  function paint() {
    list.innerHTML = ACCTS.map(function (a) {
      var on = a === cur;
      return '<button type="button" class="lg-acct" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-k="' + a.key + '">' + U.icon(a.ic) + '<span><b>' + a.name + '</b><small>' + a.sub + '</small></span><span class="ck">' + U.icon('check') + '</span></button>';
    }).join('');
    idI.value = cur.id; pwI.value = PW;
    document.getElementById('err-id').textContent = ''; document.getElementById('err-pw').textContent = '';
    idI.classList.remove('is-error'); pwI.classList.remove('is-error');
    document.getElementById('dest').textContent = '로그인하면 ' + U.josa(({ admin: '통합관리', pos: '매장 POS', kds: '주방 화면' })[cur.key], '으로/로') + ' 이동해요.';
  }
  list.addEventListener('click', function (e) { var b = e.target.closest('.lg-acct'); if (!b) return; cur = ACCTS.filter(function (a) { return a.key === b.dataset.k; })[0]; paint(); list.querySelector('[aria-checked=true]').focus(); });
  list.addEventListener('keydown', function (e) {
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) < 0) return;
    e.preventDefault(); var i = ACCTS.indexOf(cur); i = (i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + ACCTS.length) % ACCTS.length;
    cur = ACCTS[i]; paint(); list.querySelector('[aria-checked=true]').focus();
  });
  document.querySelector('[data-testid=login-form]').addEventListener('submit', function (e) {
    e.preventDefault();
    var acct = ACCTS.filter(function (a) { return a.id === idI.value.trim(); })[0];
    var ok = true;
    if (!idI.value.trim()) { document.getElementById('err-id').textContent = '아이디를 입력해 주세요.'; idI.classList.add('is-error'); ok = false; }
    else if (!acct) { document.getElementById('err-id').textContent = '등록되지 않은 아이디예요. 위 계정 중 하나를 골라 주세요.'; idI.classList.add('is-error'); ok = false; }
    if (ok && pwI.value !== PW) { document.getElementById('err-pw').textContent = '비밀번호가 맞지 않아요.'; pwI.classList.add('is-error'); ok = false; }
    if (!ok) { (idI.classList.contains('is-error') ? idI : pwI).focus(); return; }
    var s = U.session(acct.key); s.in = true; U.setSession(acct.key, s);
    location.href = next && next.indexOf(acct.file) === 0 ? next : acct.file;
  });
  paint();
  if (window.DemoKit && DemoKit.reset) DemoKit.reset({ confirm: '처음 상태로 되돌릴까요? 바꾼 내용이 모두 지워져요.', onReset: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('oneulsang.v1.') === 0) localStorage.removeItem(k); }); location.reload(); } });
})();
