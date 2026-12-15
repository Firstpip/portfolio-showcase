/* M4 계정 등록 팝업 — 한 장 폼(왼쪽 항목 이름·설명 / 오른쪽 입력, 설정 화면의 줄 체계) */
(function (W) {
  'use strict';
  var D = W.D, U = W.U, $ = U.$, $$ = U.$$, esc = U.esc;
  var DESC = { naver: '검색광고 · 쇼핑검색', google: '검색 · 디스플레이', meta: '페이스북 · 인스타그램' };

  function open(done) {
    var st = { media: null, verified: false };
    var media = D.media().filter(function (m) { return D.MEDIA_NAME[m.id]; });
    var first = '<span class="nowrap">' + D.nextRun() + '</span> <span class="nowrap">(2026.12.15 데이터)</span>';
    function optsHtml() {
      return '<div class="opts row" role="radiogroup" aria-label="매체">' + media.map(function (m) {
        return '<button type="button" class="opt" role="radio" aria-checked="' + (st.media === m.id) + '" data-media-option="' + m.id + '"><span class="radio"></span><span><b>' + m.name + '</b><small>' + DESC[m.id] + '</small></span></button>';
      }).join('') + '</div>';
    }
    function idHtml() {
      var hint = st.media ? D.MEDIA_SEED.filter(function (m) { return m.id === st.media; })[0].idHint : '먼저 매체를 고르세요';
      return '<label class="sr" for="ra-id">계정 ID</label><div class="id-row"><span class="ctl" style="flex:1"><input id="ra-id" data-account-id autocomplete="off" spellcheck="false" placeholder="' + esc(hint.replace(/^.*\(예: (.*)\)$/, '$1')) + '"' + (st.media ? '' : ' disabled') + '></span>' +
        '<button type="button" class="btn" data-account-verify' + (st.media ? '' : ' disabled') + '>연결 확인</button></div><p class="hint" style="margin-top:8px" data-id-hint>' + esc(hint) + '</p>' +
        '<p class="err" style="margin-top:8px" data-id-err></p><div class="verify" data-verify aria-live="polite"></div>';
    }
    var dlg = U.modal(
      '<div class="m-head"><div><h2 class="modal-title" id="dlg-t">매체 계정 등록</h2><p class="modal-desc">내가 관리하는 광고 계정을 등록하면 매일 ' + D.schedule().time + '에 전날 데이터를 모읍니다.</p></div>' +
      '<button type="button" class="icon-btn m-close" data-close aria-label="닫기">' + U.ico('x') + '</button></div>' +
      '<div class="m-body">' +
      '<div class="set-row form-row"><div><p class="label">매체</p><p class="hint">관리 계정이 있는 매체</p></div>' + optsHtml() + '</div>' +
      '<div class="set-row form-row"><div><p class="label">계정 확인</p><p class="hint">조회 권한이 있는지 매체에 물어봅니다</p></div><div data-id-slot>' + idHtml() + '</div></div>' +
      '<div class="set-row form-row"><div><p class="label">고객사</p><p class="hint">이 계정의 데이터가 합쳐질 곳</p></div><div><label class="sr" for="ra-client">연결 고객사</label>' +
      U.select('id="ra-client" data-account-client', [['', '고객사 선택']].concat(D.CLIENTS.map(function (c) { return [c.id, c.name]; })), '') +
      '<p class="err" style="margin-top:8px" data-client-err></p><p class="hint" style="margin-top:8px">한 계정은 고객사 한 곳에 연결합니다.<br>첫 수집 ' + first + '</p></div></div></div>' +
      '<div class="m-foot"><button class="btn btn-plain" type="button" data-close>취소</button><button class="btn btn-dark" type="button" data-account-submit>등록</button></div>',
      { wide: true, framed: true });

    function check(showEmpty) {
      var inp = $('[data-account-id]', dlg), val = inp.value.trim(), err = $('[data-id-err]', dlg), msg = '';
      if (!val) msg = showEmpty ? '계정 ID를 입력하세요.' : '';
      else if (!D.ID_RULE[st.media].test(val)) msg = D.MEDIA_NAME[st.media] + ' 계정 ID 형식이 아닙니다. ' + D.MEDIA_SEED.filter(function (m) { return m.id === st.media; })[0].idHint;
      else { var dup = D.accounts().filter(function (a) { return a.acct === val; })[0]; if (dup) msg = '이미 등록된 계정입니다 (등록 ' + D.PEOPLE[dup.owner].name + ', ' + D.client(dup.client).name + ').'; }
      err.innerHTML = msg ? U.ico('alert', 'ico-16') + '<span>' + esc(msg) + '</span>' : '';
      inp.parentNode.classList.toggle('invalid', !!msg);
      return !msg && !!val;
    }
    function clearVerify() { var out = $('[data-verify]', dlg); out.innerHTML = ''; out.className = 'verify'; }
    function bindId() {
      var inp = $('[data-account-id]', dlg);
      inp.addEventListener('input', function () { st.verified = false; clearVerify(); if ($('[data-id-err]', dlg).innerHTML) check(false); });
      inp.addEventListener('blur', function () { if (inp.value.trim()) check(false); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
      $('[data-account-verify]', dlg).addEventListener('click', verify);
    }
    function verify() {
      clearVerify();
      if (!check(true)) { $('[data-account-id]', dlg).focus(); return; }
      var out = $('[data-verify]', dlg), val = $('[data-account-id]', dlg).value.trim();
      out.className = 'verify wait'; out.innerHTML = U.ico('wait', 'ico-16') + '<span>' + D.MEDIA_NAME[st.media] + '에 연결 확인 중…</span>';
      setTimeout(function () {
        if (/000$/.test(val)) { st.verified = false; out.className = 'verify bad'; out.innerHTML = U.ico('alert', 'ico-16') + '<span>권한 없음 — 매체 관리자 화면에서 이 계정의 조회 권한을 주세요.</span>'; $('[data-account-id]', dlg).parentNode.classList.add('invalid'); return; }
        st.verified = true; st.acct = val; out.className = 'verify ok'; out.innerHTML = U.ico('ok', 'ico-16') + '<span>권한 확인됨 · 보고서 조회 권한 · 최근 30일 집행 기록 있음</span>';
      }, 400);
    }
    $$('[data-media-option]', dlg).forEach(function (b) {
      b.addEventListener('click', function () {
        st.media = b.getAttribute('data-media-option'); st.verified = false;
        $$('[data-media-option]', dlg).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        $('[data-id-slot]', dlg).innerHTML = idHtml(); bindId();
      });
    });
    bindId();
    var sel = $('[data-account-client]', dlg);
    sel.addEventListener('change', function () { $('[data-client-err]', dlg).innerHTML = ''; sel.parentNode.classList.remove('invalid'); });
    $('[data-account-submit]', dlg).addEventListener('click', function () {
      var ok = true;
      if (!st.media) { ok = false; }
      if (!st.verified) {
        ok = false;
        var out = $('[data-verify]', dlg);
        if (!out.innerHTML) { out.className = 'verify bad'; out.innerHTML = U.ico('alert', 'ico-16') + '<span>' + (st.media ? '‘연결 확인’으로 조회 권한을 먼저 확인하세요.' : '매체를 먼저 고르세요.') + '</span>'; }
      }
      if (!sel.value) { ok = false; sel.parentNode.classList.add('invalid'); $('[data-client-err]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>연결할 고객사를 고르세요.</span>'; }
      if (!ok) return;
      var id = 'n' + Date.now().toString(36), accs = D.accounts(), jobs = D.jobs();
      accs.push({ id: id, media: st.media, acct: st.acct, client: sel.value, owner: D.ME, enabled: true, since: D.TODAY, fresh: true, collected: false });
      jobs.push({ id: 'j' + id, acc: id, start: '—', rows: 0, dur: '—', status: 'waiting', err: D.TODAY + ' 등록 — ' + D.nextRun() + ' 첫 수집' });
      D.save('accounts', accs); D.save('jobs', jobs);
      U.closeModal(true);
      U.toast('계정을 등록했습니다 · ' + D.nextRun() + '부터 수집');
      done && done(id);
    });
  }
  W.Register = { open: open };
})(window);
