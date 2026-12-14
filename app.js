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
  var SINGLE_SUB = '이 사이트 안의 세부 주소로 게시되었어요. 링크는 바로 열려요.';
  function showDone(id, name, size, html) {
    var url = pageUrl(id);
    $('done-title').textContent = '페이지가 게시되었어요!';
    $('done-sub').textContent = SINGLE_SUB;
    $('result-list').hidden = true; $('single-card').hidden = false; $('preview').hidden = false;
    $('pub-url').value = url;
    $('preview-url').textContent = url;
    $('open-link').href = LIVE ? url : '#preview';
    $('file-name').textContent = name;
    $('file-size').textContent = fmtSize(size);
    $('copy-btn').textContent = '링크 복사';
    $('preview-frame').srcdoc = html;
    show(true);
  }

  function copyText(text, btn, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    btn.textContent = '복사됨';
    setTimeout(function () { btn.textContent = label; }, 1500);
  }

  // 여러 파일 결과: 파일마다 주소 또는 건너뛴 이유를 한 줄씩 보여 줍니다.
  function showResults(results) {
    var ok = results.filter(function (r) { return r.id; });
    var list = $('result-list');
    list.textContent = '';
    $('done-title').textContent = ok.length ? ok.length + '개 페이지가 게시되었어요!' : '게시된 페이지가 없어요';
    $('done-sub').textContent = ok.length === results.length ? '모두 이 사이트 안의 세부 주소로 게시되었어요.'
      : '전체 ' + results.length + '개 중 ' + ok.length + '개가 게시되었고, ' + (results.length - ok.length) + '개는 건너뛰었어요.';
    results.forEach(function (r) {
      var row = document.createElement('div');
      row.style.cssText = 'background:#FFFFFF;border:1px solid ' + (r.id ? '#E4E7EC' : '#F3C9A5') + ';border-radius:14px;padding:14px 16px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center';
      var info = document.createElement('div');
      info.style.cssText = 'flex:999 1 260px;min-width:0;display:flex;flex-direction:column;gap:4px';
      var title = document.createElement('div');
      title.style.cssText = 'font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      title.textContent = r.id ? r.name : r.file;
      var sub = document.createElement('div');
      sub.style.cssText = 'font-size:13px;overflow-wrap:anywhere;color:' + (r.id ? '#5B6270' : '#8A4B00');
      info.appendChild(title); info.appendChild(sub);
      row.appendChild(info);
      if (r.id) {
        var url = pageUrl(r.id);
        sub.style.fontFamily = "'Space Grotesk',monospace";
        sub.textContent = url;
        var copy = document.createElement('button');
        copy.type = 'button'; copy.className = 'btn'; copy.textContent = '링크 복사';
        copy.style.cssText = 'min-height:44px;padding:0 16px;border:0;border-radius:10px;background:#2F5BEA;color:#FFFFFF;font:inherit;font-weight:700;font-size:14px;cursor:pointer';
        copy.addEventListener('click', function () { copyText(url, copy, '링크 복사'); });
        var open = document.createElement('a');
        open.className = 'ghost'; open.href = url; open.target = '_blank'; open.rel = 'noopener'; open.textContent = '열기';
        open.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid #D5DAE3;border-radius:10px;color:#2F343D;text-decoration:none;font-size:14px;box-sizing:border-box';
        row.appendChild(copy); row.appendChild(open);
      } else {
        sub.textContent = '건너뜀: ' + r.error;
      }
      list.appendChild(row);
    });
    list.hidden = false; $('single-card').hidden = true; $('preview').hidden = true;
    show(true);
  }

  function checkFile(file) {
    if (!/\.html?$/i.test(file.name)) return 'HTML 파일(.html)이 아니에요.';
    if (file.size === 0) return '빈 파일이에요.';
    if (file.size > MAX_BYTES) return '400KB를 넘어요. (' + fmtSize(file.size) + ')';
    return '';
  }

  // 파일 하나를 올립니다. 결과: { file, name, id, size, html } 또는 { file, error }
  function uploadOne(file, givenName) {
    var bad = checkFile(file);
    if (bad) return Promise.resolve({ file: file.name, error: bad });
    return file.text().then(function (html) {
      var name = (givenName || titleOf(html) || file.name.replace(/\.html?$/i, '')).slice(0, 40) || '이름 없는 페이지';
      var id = newId();
      return api('pages', { method: 'POST', body: JSON.stringify({ id: id, name: name, html: html }) }).then(function (r) {
        if (!r.ok) return { file: file.name, error: '저장하지 못했어요. (오류 ' + r.status + ')' };
        return { file: file.name, name: name, id: id, size: file.size, html: html };
      });
    }).catch(function () { return { file: file.name, error: '인터넷 연결 문제로 올리지 못했어요.' }; });
  }

  var MAX_FILES = 20;
  var busy = false;
  function take(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length || busy) return;
    say('');
    if (!LIVE) return say('아직 저장소에 연결되지 않아 올릴 수 없어요. 새로고침한 뒤 다시 시도해 주세요.');
    if (files.length > MAX_FILES) return say('한 번에 ' + MAX_FILES + '개까지 올릴 수 있어요. (지금 ' + files.length + '개)');
    busy = true;
    var single = files.length === 1;
    var given = single ? $('page-name').value.trim() : '';
    var results = [];
    // 한 파일씩 차례로 올립니다. 하나가 실패해도 나머지는 계속합니다.
    var chain = Promise.resolve();
    files.forEach(function (file, i) {
      chain = chain.then(function () {
        say(single ? '올리는 중…' : '올리는 중… (' + (i + 1) + '/' + files.length + ')');
        return uploadOne(file, given).then(function (r) { results.push(r); });
      });
    });
    chain.then(function () {
      busy = false;
      input.value = '';
      var ok = results.filter(function (r) { return r.id; });
      // 최신이 맨 앞에 오도록 목록에 추가
      ok.forEach(function (r) { addCard(r.name, r.id, { html: r.html, first: true }); });
      offset += ok.length;
      if (single && !ok.length) return say(results[0].error.replace(/^/, '올리지 못했어요. '));
      say('');
      if (single) showDone(ok[0].id, ok[0].name, ok[0].size, ok[0].html);
      else showResults(results);
    });
  }

  input.addEventListener('change', function () { take(input.files); });
  ['dragover', 'dragenter'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
  dz.addEventListener('drop', function (e) { take(e.dataTransfer.files); });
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
