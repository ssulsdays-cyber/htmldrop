// htmldrop 메인 페이지 동작.
// config.js에 Supabase 값이 있으면 실제로 저장하고, 없으면 예시(데모) 모드로 동작합니다.
(function () {
  var cfg = window.HTMLDROP_CONFIG || {};
  var API = (cfg.SUPABASE_URL || '').replace(/\/+$/, '');
  var KEY = cfg.SUPABASE_KEY || '';
  var LIVE = !!(API && KEY);
  var MAX_BYTES = 400 * 1024;
  var PAGE_SIZE = 12;

  var $ = function (id) { return document.getElementById(id); };
  var up = $('screen-upload'), done = $('screen-done'), input = $('file-input'), dz = $('dropzone');
  var grid = $('page-grid'), more = $('feed-more'), msg = $('upload-msg');

  function api(path, opts) {
    opts = opts || {};
    var headers = { apikey: KEY };
    if (opts.body) { headers['Content-Type'] = 'application/json'; headers.Prefer = 'return=minimal'; }
    return fetch(API + '/rest/v1/' + path, { method: opts.method || 'GET', headers: headers, body: opts.body });
  }
  function pageUrl(id) { return new URL('p/' + id, location.href.split(/[?#]/)[0]).href; }
  function show(isDone) { up.hidden = isDone; done.hidden = !isDone; window.scrollTo(0, 0); }
  function say(text) { msg.textContent = text || ''; msg.hidden = !text; }
  function fmtSize(bytes) { var kb = bytes / 1024; return kb < 1024 ? kb.toFixed(1) + ' KB' : (kb / 1024).toFixed(1) + ' MB'; }
  function newId() {
    var chars = 'abcdefghijklmnopqrstuvwxyz0123456789', out = '', rnd = new Uint8Array(8);
    crypto.getRandomValues(rnd);
    for (var i = 0; i < rnd.length; i++) out += chars[rnd[i] % chars.length];
    return out;
  }
  function titleOf(html) {
    var m = /<title[^>]*>([^<]*)<\/title>/i.exec(html);
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
  }

  // ---------- 올라온 페이지 목록 ----------
  var EXAMPLES = [
    ['우리 반 소개 페이지', 'class-intro'], ['여름 여행 사진첩', 'summer-trip'], ['동아리 모집 안내', 'club-join'],
    ['내 포트폴리오', 'portfolio'], ['생일 파티 초대장', 'birthday'], ['미니 계산기', 'calculator']
  ];
  var thumbWatcher = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      thumbWatcher.unobserve(e.target);
      loadThumb(e.target);
    });
  }, { rootMargin: '300px' }) : null;

  function loadThumb(frame) {
    var id = frame.getAttribute('data-id');
    api('pages?id=eq.' + id + '&select=html').then(function (r) { return r.json(); }).then(function (rows) {
      if (rows && rows[0]) frame.srcdoc = rows[0].html;
    }).catch(function () {});
  }

  function addCard(name, id, opts) {
    opts = opts || {};
    var a = document.createElement('a');
    a.className = 'pg';
    a.href = opts.href || ('p/' + id);
    a.style.cssText = 'display:flex;flex-direction:column;background:#FFFFFF;border:1px solid #E4E7EC;border-radius:16px;overflow:hidden;text-decoration:none;color:#15171C;transition:all .15s';
    var thumb = document.createElement('div');
    thumb.className = 'thumb';
    thumb.setAttribute('aria-hidden', 'true');
    var frame = document.createElement('iframe');
    frame.setAttribute('sandbox', '');          // 썸네일에서는 스크립트를 실행하지 않습니다.
    frame.setAttribute('tabindex', '-1');
    frame.setAttribute('scrolling', 'no');
    frame.setAttribute('loading', 'lazy');
    frame.title = '';
    if (opts.src) frame.src = opts.src;
    else if (opts.html) frame.srcdoc = opts.html;
    else { frame.setAttribute('data-id', id); if (thumbWatcher) thumbWatcher.observe(frame); else loadThumb(frame); }
    thumb.appendChild(frame);
    var meta = document.createElement('div');
    meta.style.cssText = 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:4px';
    var t = document.createElement('div');
    t.style.cssText = 'font-weight:700;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    t.textContent = name;
    var p = document.createElement('div');
    p.style.cssText = "font-family:'Space Grotesk',monospace;font-size:13px;color:#5B6270";
    p.textContent = '/p/' + id;
    meta.appendChild(t); meta.appendChild(p);
    a.appendChild(thumb); a.appendChild(meta);
    if (opts.first && grid.firstChild) grid.insertBefore(a, grid.firstChild); else grid.appendChild(a);
  }

  var offset = 0, loading = false, finished = false;
  function loadMore() {
    if (!LIVE || loading || finished) return;
    loading = true;
    more.textContent = '불러오는 중…';
    api('pages?select=id,name&order=created_at.desc&limit=' + PAGE_SIZE + '&offset=' + offset)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) {
        rows.forEach(function (row) { addCard(row.name, row.id); });
        offset += rows.length;
        finished = rows.length < PAGE_SIZE;
        more.textContent = finished ? (offset ? '여기까지가 전부예요.' : '아직 올라온 페이지가 없어요. 첫 번째로 올려 보세요!') : '';
        loading = false;
        if (!finished && sentinelVisible()) loadMore();
      })
      .catch(function () { loading = false; finished = true; more.textContent = '목록을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.'; });
  }
  function sentinelVisible() { return more.getBoundingClientRect().top < window.innerHeight + 400; }

  if (LIVE) {
    $('demo-btn').parentNode.hidden = true;
    loadMore();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { if (e[0].isIntersecting) loadMore(); }, { rootMargin: '400px' }).observe(more);
    } else {
      window.addEventListener('scroll', function () { if (sentinelVisible()) loadMore(); });
    }
  } else {
    $('feed-hint').textContent += ' (예시)';
    EXAMPLES.forEach(function (e) { addCard(e[0], e[1], { href: 'p/' + e[1] + '/', src: 'p/' + e[1] + '/' }); });
  }

  // ---------- 올리기 ----------
  function showDone(id, name, size, html) {
    var url = pageUrl(id);
    $('pub-url').value = url;
    $('preview-url').textContent = url;
    $('open-link').href = LIVE ? url : '#preview';
    $('file-name').textContent = name;
    $('file-size').textContent = fmtSize(size);
    $('copy-btn').textContent = '링크 복사';
    $('preview-frame').srcdoc = html;
    show(true);
  }

  var busy = false;
  function take(file) {
    if (!file || busy) return;
    say('');
    if (!/\.html?$/i.test(file.name)) return say('HTML 파일(.html)만 올릴 수 있어요.');
    if (file.size === 0) return say('빈 파일이에요.');
    if (file.size > MAX_BYTES) return say('파일이 너무 커요. 400KB 이하만 올릴 수 있어요. (지금 ' + fmtSize(file.size) + ')');
    busy = true;
    file.text().then(function (html) {
      var name = ($('page-name').value.trim() || titleOf(html) || file.name.replace(/\.html?$/i, '')).slice(0, 40) || '이름 없는 페이지';
      var id = newId();
      if (!LIVE) { busy = false; return say('아직 저장소에 연결되지 않아 올릴 수 없어요. 새로고침한 뒤 다시 시도해 주세요.'); }
      say('올리는 중…');
      return api('pages', { method: 'POST', body: JSON.stringify({ id: id, name: name, html: html }) }).then(function (r) {
        busy = false;
        if (!r.ok) return say('올리지 못했어요. 잠시 뒤 다시 시도해 주세요. (오류 ' + r.status + ')');
        say('');
        addCard(name, id, { html: html, first: true });
        offset += 1;
        showDone(id, name, file.size, html);
      });
    }).catch(function () { busy = false; say('올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'); });
  }

  input.addEventListener('change', function () { take(input.files[0]); });
  ['dragover', 'dragenter'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
  dz.addEventListener('drop', function (e) { take(e.dataTransfer.files[0]); });
  $('demo-btn').addEventListener('click', function () {
    showDone('a8f3k2zq', 'my-page.html', 12698, '<h1 style="font-family:sans-serif;padding:40px">예시 페이지</h1>');
  });
  $('copy-btn').addEventListener('click', function () {
    var v = $('pub-url').value;
    if (navigator.clipboard) navigator.clipboard.writeText(v).catch(function () {});
    else { $('pub-url').select(); document.execCommand('copy'); }
    $('copy-btn').textContent = '복사됨';
  });
  $('reset-btn').addEventListener('click', function () { input.value = ''; $('page-name').value = ''; say(''); show(false); });
})();
