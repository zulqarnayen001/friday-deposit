/* The Friday deposit: interactive video player.
   A custom player around a native <video> with no native controls. Data comes from window.FD_DATA.media[id]
   (written by tools/make_storyboard.py --media from the files in site/media/, so it also works from file://).
   Captions and the transcript are HTML text from the VTT and transcript JSON; chapters from the chapters VTT;
   "Your turn" pauses from <id>.yourturn.json, with lines.js yt1 and yt2 as the wording when the JSON has none.

   Markup: <div class="player" data-video="record-a-deposit" data-title="..." data-pauses="on" data-transcript="open"></div>
   Optional: data-clip="ch4" (play only chapter 4), data-src-alt="ch4-release-12-4" (use that file if it exists).
   Events: the root fires a bubbling "fdplayer" CustomEvent with detail {type: 'play'|'ended'|'progress'|'answer', ...}. */
(function () {
  'use strict';
  var D = window.FD_DATA || {};
  var MEDIA = D.media || {};
  var LINES = D.lines || {};
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;

  var ICON = {
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    back: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4v4.5h4.5"/><text x="12" y="15.2" font-size="7.2" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none" font-family="Figtree, sans-serif">10</text>',
    vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    cc: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M10.5 10.2a2.3 2.3 0 1 0 0 3.6M16.5 10.2a2.3 2.3 0 1 0 0 3.6"/>',
    chap: '<path d="M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11"/>',
    tr: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    fsx: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    keys: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M7.5 14h9"/>',
    q: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.1-2.4 3.7M12 17.2v.3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M7 7l10 10M17 7L7 17"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'
  };
  function svg(name, size) {
    return '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function spoken(s) { s = Math.max(0, Math.floor(s || 0)); var m = Math.floor(s / 60), r = s % 60; return (m ? m + (m === 1 ? ' minute ' : ' minutes ') : '') + r + (r === 1 ? ' second' : ' seconds'); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function pickData(id) {
    return MEDIA[id] || null;
  }

  /* the wording for a pause: the JSON's own, or lines.js yt1 / yt2 */
  function pauseText(p) {
    var L = (LINES.FILM && LINES.FILM[p.id]) || LINES[p.id] || {};
    if (typeof L === 'string') L = { q: L };
    var q = p.question || L.q || L.question || '';
    var opts = p.options && p.options.length ? p.options : (L.opts || L.options || []).map(function (o) {
      if (typeof o === 'string') return { text: o };
      return { text: o.text || o.t || o.label || '', correct: !!(o.correct || o.ok || o.right) };
    });
    if (opts.length && !opts.some(function (o) { return o.correct; }) && typeof L.answer === 'number') opts[L.answer].correct = true;
    return { q: q, opts: opts, right: p.right || L.right || L.good || '', wrong: p.wrong || L.wrong || L.bad || '' };
  }

  function mount(root) {
    if (root._fd) return root._fd;
    var n = ++uid;
    var id = root.getAttribute('data-video');
    var alt = root.getAttribute('data-src-alt');
    var data = pickData(id);
    var clipName = root.getAttribute('data-clip');
    var clip = null;
    if (alt && MEDIA[alt] && MEDIA[alt].available) { data = MEDIA[alt]; }
    else if (clipName && data && data.available && data.chapters) {
      var ci = parseInt(clipName.replace(/\D/g, ''), 10) - 1;
      if (data.chapters[ci]) clip = { start: data.chapters[ci].start, end: data.chapters[ci].end };
    }
    var title = root.getAttribute('data-title') || 'Video';
    root.classList.add('pl');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Video player: ' + title);

    /* ---------- not there yet: a tidy poster, no requests ---------- */
    if (!data || !data.available) {
      root.classList.add('pl-pending');
      root.innerHTML = '<div class="pl-main"><div class="pl-screen"><div class="pl-wait"><span class="pl-wait-ic">' + svg('play', 30) + '</span>'
        + '<b>The video is being rendered</b><span>' + esc(root.getAttribute('data-pending') || 'It will appear here as soon as it is ready. The help article covers the same steps in the meantime.') + '</span></div></div></div>';
      var api0 = { ready: false, data: null };
      root._fd = api0;
      return api0;
    }

    var chapters = (data.chapters || []).slice();
    var caps = data.captions || [];
    var lines = data.transcript && data.transcript.length ? data.transcript : caps;
    var pauses = (root.getAttribute('data-pauses') === 'off' ? [] : (data.pauses || [])).map(function (p) { return { id: p.id, time: +p.time, hot: p.hotspot || null, txt: pauseText(p), fired: false }; })
      .filter(function (p) { return isFinite(p.time) && p.txt.q && p.txt.opts.length; });
    var t0 = clip ? clip.start : 0;
    var tEnd = clip ? clip.end : (data.duration || 0);
    if (clip) { pauses = []; chapters = []; }

    /* ---------- build ---------- */
    var trOpen = root.getAttribute('data-transcript') === 'open';
    root.innerHTML = '';
    var main = el('div', 'pl-main');
    var screen = el('div', 'pl-screen');
    var video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    if (data.poster) video.poster = data.poster;
    video.src = data.src + (clip ? '#t=' + clip.start.toFixed(2) + ',' + clip.end.toFixed(2) : '');
    video.setAttribute('aria-describedby', 'pl' + n + '-desc');
    screen.appendChild(video);
    var desc = el('p', 'sr'); desc.id = 'pl' + n + '-desc'; desc.textContent = title + '. Captions and a transcript are available.'; screen.appendChild(desc);
    var capBox = el('div', 'pl-cap'); capBox.setAttribute('aria-hidden', 'true'); screen.appendChild(capBox);
    var big = el('button', 'pl-big', svg('play', 40) + '<span class="sr">Play the video: ' + esc(title) + '</span>'); big.type = 'button'; screen.appendChild(big);
    var blocked = el('button', 'pl-blocked', svg('mute', 22) + '<span>Sound is blocked. Select to turn it on.</span>'); blocked.type = 'button'; blocked.hidden = true; screen.appendChild(blocked);
    main.appendChild(screen);
    // Keep the overlay in full screen. Inline players reserve space below the picture.
    function placeCaptions() {
      var strip = main.clientWidth < 600 && !root.classList.contains('pl-fs-on');
      if (strip && capBox.parentNode !== main) screen.after(capBox);
      if (!strip && capBox.parentNode !== screen) screen.appendChild(capBox);
    }
    new ResizeObserver(placeCaptions).observe(main);

    /* your turn card (guide layer) */
    var yt = el('dialog', 'pl-yt'); yt.setAttribute('role', 'dialog'); yt.setAttribute('aria-modal', 'true'); yt.setAttribute('aria-labelledby', 'pl' + n + '-q');
    yt.innerHTML = '<p class="pl-yt-tag"></p><p class="pl-yt-q" id="pl' + n + '-q" tabindex="-1"></p><div class="pl-yt-opts"></div>'
      + '<p class="pl-hint" role="status"></p><p class="pl-yt-fb" role="status"></p><div class="pl-yt-go"><button type="button" class="btn sm pl-yt-cont" hidden>Keep watching</button></div>';
    main.appendChild(yt);

    /* control bar */
    var bar = el('div', 'pl-bar');
    var seekWrap = el('div', 'pl-seek');
    var track = el('div', 'pl-track'); track.setAttribute('aria-hidden', 'true');
    var fill = el('div', 'pl-fill'); track.appendChild(fill);
    var segs = el('div', 'pl-segs'); track.appendChild(segs);
    var marks = el('div', 'pl-marks'); track.appendChild(marks);
    seekWrap.appendChild(track);
    var range = document.createElement('input');
    range.type = 'range'; range.className = 'pl-range'; range.min = '0'; range.max = '100'; range.step = '0.1'; range.value = '0';
    range.setAttribute('aria-label', 'Seek');
    seekWrap.appendChild(range);
    var tip = el('div', 'pl-tip'); tip.setAttribute('aria-hidden', 'true'); tip.hidden = true; seekWrap.appendChild(tip);


    var row = el('div', 'pl-row');
    function ibtn(cls, icon, label, extra) {
      var b = el('button', 'pl-b ' + cls, svg(icon) + (extra || ''));
      b.type = 'button'; b.setAttribute('aria-label', label); b.setAttribute('data-tip', label);
      return b;
    }
    var bPlay = ibtn('pl-play', 'play', 'Play');
    var bBack = ibtn('pl-back', 'back', 'Back 10 seconds');
    var time = el('span', 'pl-time', '0:00 / 0:00'); time.setAttribute('aria-hidden', 'true');

    var bMute = ibtn('pl-mute', 'vol', 'Mute');
    var bSpeed = el('button', 'pl-b pl-speed', '<span class="v">1×</span>'); bSpeed.type = 'button';
    bSpeed.setAttribute('aria-label', 'Speed, 1×'); bSpeed.setAttribute('aria-haspopup', 'true'); bSpeed.setAttribute('aria-expanded', 'false'); bSpeed.setAttribute('data-tip', 'Speed');
    var bCC = ibtn('pl-cc', 'cc', 'Captions'); bCC.setAttribute('aria-pressed', 'true');
    var bChap = ibtn('pl-chap', 'chap', 'Chapters'); bChap.setAttribute('aria-haspopup', 'true'); bChap.setAttribute('aria-expanded', 'false');
    var bTr = ibtn('pl-trb', 'tr', 'Transcript'); bTr.setAttribute('aria-pressed', trOpen ? 'true' : 'false');
    var bQ = el('button', 'pl-b pl-qs', '<span class="sw" aria-hidden="true"><i></i></span><span class="lbl">Pause for questions</span>'); bQ.type = 'button';
    bQ.setAttribute('role', 'switch'); bQ.setAttribute('aria-checked', 'true');
    var bKeys = ibtn('pl-keys', 'keys', 'Keyboard shortcuts'); bKeys.setAttribute('aria-haspopup', 'dialog'); bKeys.setAttribute('aria-expanded', 'false');
    var bFs = ibtn('pl-fs', 'fs', 'Full screen');
    var more = el('button', 'pl-b pl-more', '<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7" stroke-width="5" stroke-dasharray="3 2.5"/><circle cx="12" cy="12" r="6" stroke-width="3"/></svg>');
    more.type = 'button';
    more.setAttribute('aria-label', 'More settings');
    more.setAttribute('aria-expanded', 'false');
    var settings = el('div', 'pl-settings');
    settings.id = 'settings' + n;
    settings.hidden = true;
    more.setAttribute('aria-controls', settings.id);
    bSpeed.prepend('Speed ');
    bTr.append('Transcript');
    bKeys.append('Keyboard shortcuts');
    settings.appendChild(bSpeed);
    if (pauses.length) settings.appendChild(bQ);
    if (lines.length) settings.appendChild(bTr);
    settings.appendChild(bKeys);
    row.append(bPlay, bBack, time, seekWrap, bMute, bCC);
    if (chapters.length) row.appendChild(bChap);
    row.append(bFs, more, settings);
    function toggleSettings(show, focus) {
      settings.hidden = !show;
      more.setAttribute('aria-expanded', String(show));
      if (focus) (show ? bSpeed : more).focus();
    }
    more.onclick = function () { closeMenus(false); toggleSettings(settings.hidden, true); };
    document.addEventListener('click', function (e) {
      if (!settings.contains(e.target) && !more.contains(e.target)) toggleSettings(false);
    });
    settings.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !settings.contains(e.relatedTarget) && e.relatedTarget !== more) toggleSettings(false);
    });
    bar.appendChild(row);
    main.appendChild(bar);

    var speedMenu = el('ul', 'pl-menu pl-speedm'); speedMenu.setAttribute('role', 'menu'); speedMenu.setAttribute('aria-label', 'Speed'); speedMenu.hidden = true;
    [0.75, 1, 1.25, 1.5].forEach(function (r) {
      var li = el('li'); li.setAttribute('role', 'none');
      var b = el('button', '', (r === 1 ? '1' : String(r)) + '×'); b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', r === 1 ? 'true' : 'false'); b.setAttribute('data-r', r);
      li.appendChild(b); speedMenu.appendChild(li);
    });
    main.appendChild(speedMenu);
    var chapMenu = el('ul', 'pl-menu pl-chapm'); chapMenu.setAttribute('role', 'menu'); chapMenu.setAttribute('aria-label', 'Chapters'); chapMenu.hidden = true;
    chapters.forEach(function (c, i) {
      var li = el('li'); li.setAttribute('role', 'none');
      var b = el('button', '', '<span class="cn">' + (i + 1) + '</span><span class="ct">' + esc(c.title) + '</span><span class="cs">' + fmt(c.start) + '</span>'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.setAttribute('data-i', i);
      li.appendChild(b); chapMenu.appendChild(li);
    });
    main.appendChild(chapMenu);
    var keysPop = el('div', 'pl-pop'); keysPop.hidden = true; keysPop.setAttribute('role', 'dialog'); keysPop.setAttribute('aria-labelledby', 'pl' + n + '-kh');
    keysPop.innerHTML = '<div class="pl-pop-h"><p id="pl' + n + '-kh" class="pl-pop-t">Keyboard shortcuts</p><button type="button" class="pl-b pl-pop-x" aria-label="Close">' + svg('x', 20) + '</button></div>'
      + '<dl><dt><kbd>Space</kbd> or <kbd>K</kbd></dt><dd>Play or pause</dd><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Back or forward 5 seconds</dd>'
      + '<dt><kbd>C</kbd></dt><dd>Captions on or off</dd><dt><kbd>F</kbd></dt><dd>Full screen</dd>'
      + (lines.length ? '<dt><kbd>T</kbd></dt><dd>Transcript</dd>' : '')
      + (chapters.length ? '<dt><kbd>1</kbd> to <kbd>' + chapters.length + '</kbd></dt><dd>Go to a chapter</dd>' : '')
      + '</dl><p class="pl-pop-n">The shortcuts work while the player has focus. Space presses a button when a button has focus.</p>';
    main.appendChild(keysPop);
    var live = el('p', 'sr'); live.setAttribute('aria-live', 'polite'); main.appendChild(live);
    root.appendChild(main);

    /* transcript */
    var trBox = null, trList = null, trItems = [], trCount = null, trSearch = null;
    if (lines.length) {
      trBox = el('section', 'pl-tr'); trBox.setAttribute('aria-label', 'Transcript: ' + title); trBox.hidden = !trOpen;
      var trh = el('div', 'pl-trh', '<p class="pl-trt">Transcript</p><p class="pl-trn">Select a line to jump to it.</p>');
      trBox.appendChild(trh);
      var sl = el('div', 'pl-trs');
      var lab = el('label', 'sr', 'Search the transcript'); lab.htmlFor = 'pl' + n + '-s';
      trSearch = document.createElement('input'); trSearch.type = 'search'; trSearch.id = 'pl' + n + '-s'; trSearch.placeholder = 'Search the transcript'; trSearch.autocomplete = 'off';
      sl.appendChild(lab); sl.insertAdjacentHTML('beforeend', svg('search', 18)); sl.appendChild(trSearch);
      trBox.appendChild(sl);
      trCount = el('p', 'pl-trc'); trCount.setAttribute('aria-live', 'polite'); trBox.appendChild(trCount);
      trList = el('ol', 'pl-trl');
      var lastCh = null, lastSp = null;
      lines.forEach(function (c, i) {
        var chIdx = chapterIndexOf(c);
        if (chapters.length && chIdx !== lastCh && chIdx >= 0) {
          var h = el('li', 'pl-trch', esc(chapters[chIdx].title)); h.setAttribute('aria-hidden', 'true'); trList.appendChild(h); lastCh = chIdx;
        }
        var li = el('li', 'pl-trli');
        var b = el('button', ''); b.type = 'button'; b.setAttribute('data-i', i);
        var who = c.speaker && c.speaker !== lastSp ? '<span class="pl-trsp">' + esc(c.speaker) + '</span>' : '';
        lastSp = c.speaker || lastSp;
        b.innerHTML = '<span class="pl-trts">' + fmt(c.start - t0) + '</span><span class="pl-trx">' + who + '<span class="tx">' + esc(String(c.text).replace(/\s*\n\s*/g, ' ')) + '</span></span>';
        li.appendChild(b); trList.appendChild(li); trItems.push({ li: li, b: b, c: c, tx: b.querySelector('.tx'), raw: String(c.text).replace(/\s*\n\s*/g, ' ') });
      });
      trBox.appendChild(trList);
      root.appendChild(trBox);
    }
    if (trOpen) root.classList.add('pl-tr-open');

    function chapterIndexOf(c) {
      if (!chapters.length) return -1;
      if (typeof c.chapter === 'number') return Math.max(0, Math.min(chapters.length - 1, c.chapter - 1));
      if (typeof c.chapter === 'string') { for (var k = 0; k < chapters.length; k++) if (chapters[k].title === c.chapter) return k; }
      return chapterAt(c.start + 0.01);
    }
    function chapterAt(t) { for (var k = chapters.length - 1; k >= 0; k--) if (t >= chapters[k].start - 0.001) return k; return 0; }

    /* ---------- state ---------- */
    var started = false, capsOn = true, qsOn = true, dur = 0, maxSeen = 0, activePause = null;
    function duration() { return clip ? clip.end - clip.start : (dur || tEnd || 0); }
    function rel(t) { return Math.max(0, (t || 0) - t0); }

    function drawSegs() {
      segs.innerHTML = ''; marks.innerHTML = '';
      var d = duration(); if (!d) return;
      if (chapters.length) {
        chapters.forEach(function (c, i) {
          var s = el('i'); s.style.left = (c.start / d * 100) + '%'; s.style.width = (Math.max(0, (Math.min(c.end || d, d) - c.start)) / d * 100) + '%';
          segs.appendChild(s);
        });
      } else {
        var s0 = el('i'); s0.style.left = '0'; s0.style.width = '100%'; segs.appendChild(s0);
      }
      pauses.forEach(function (p) { var m = el('b'); m.style.left = (p.time / d * 100) + '%'; marks.appendChild(m); });
    }

    function setPlayIcon() {
      var playing = !video.paused && !video.ended;
      bPlay.innerHTML = svg(playing ? 'pause' : 'play');
      bPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      bPlay.setAttribute('data-tip', playing ? 'Pause' : 'Play');
      root.classList.toggle('pl-playing', playing);
    }
    function clockTime(t) {
      return id === 'record-a-deposit' && !alt && !clip && t >= duration() ? Math.round(t) : t;
    }
    function valueText(t) {
      var s = spoken(clockTime(t)) + ' of ' + spoken(clockTime(duration()));
      if (chapters.length) { var k = chapterAt(t + t0); s += ', chapter ' + (k + 1) + ': ' + chapters[k].title; }
      return s;
    }
    function drawTime() {
      var t = rel(video.currentTime), d = duration();
      time.textContent = fmt(clockTime(t)) + ' / ' + fmt(clockTime(d));
      if (document.activeElement !== range || !range._drag) range.value = d ? (t / d * 100).toFixed(2) : 0;
      range.setAttribute('aria-valuetext', valueText(t));
      fill.style.width = (d ? Math.min(100, t / d * 100) : 0) + '%';
    }
    function drawCaption() {
      var t = video.currentTime, cue = null;
      if (capsOn) for (var i = 0; i < caps.length; i++) { if (t >= caps[i].start && t < caps[i].end) { cue = caps[i]; break; } }
      var txt = cue ? cue.text : '';
      if (capBox._t === txt) return;
      capBox._t = txt;
      capBox.innerHTML = '';
      if (txt) String(txt).split(/\n/).forEach(function (ln) { var s = el('span'); s.textContent = ln; if (capBox.firstChild) capBox.append(' '); capBox.appendChild(s); });
    }
    var curLine = -1;
    function drawTranscript() {
      if (!trItems.length) return;
      var t = video.currentTime, k = -1;
      for (var i = 0; i < trItems.length; i++) { if (t >= trItems[i].c.start - 0.05) k = i; else break; }
      if (k === curLine) return;
      if (curLine >= 0 && trItems[curLine]) { trItems[curLine].li.classList.remove('now'); trItems[curLine].b.removeAttribute('aria-current'); }
      curLine = k;
      if (k >= 0) {
        var it = trItems[k]; it.li.classList.add('now'); it.b.setAttribute('aria-current', 'true');
        if (!trBox.hidden && !trSearch.value && !trBox.matches(':hover') && !trBox.contains(document.activeElement)) {
          var top = it.li.offsetTop - trList.offsetTop, h = trList.clientHeight;
          if (top < trList.scrollTop || top > trList.scrollTop + h - it.li.offsetHeight) trList.scrollTop = Math.max(0, top - h / 3);
        }
      }
    }
    var lastCh = -1;
    function tick() {
      drawTime(); drawCaption(); drawTranscript();
      if (chapters.length) { var k = chapterAt(video.currentTime); if (k !== lastCh) { lastCh = k; markChapter(k); if (k === chapters.length - 1) emit('progress'); } }
      var t = video.currentTime;
      if (t > maxSeen) { maxSeen = t; }
      if (!video.paused && qsOn && !activePause) {
        for (var i = 0; i < pauses.length; i++) { var p = pauses[i]; if (!p.fired && t >= p.time - 0.04 && t < p.time + 1.5) { firePause(p); break; } }
      }
      if (clip && t >= clip.end - 0.05 && !video.paused) { video.pause(); onEnded(); }
    }
    function markChapter(k) {
      Array.prototype.forEach.call(chapMenu.querySelectorAll('button'), function (b, i) {
        b.classList.toggle('now', i === k);
        var s = b.querySelector('.sr'); if (s) s.remove();
        if (i === k) b.insertAdjacentHTML('beforeend', '<span class="sr"> (playing now)</span>');
      });
    }
    var raf = 0;
    function loop() { tick(); if (!video.paused) raf = requestAnimationFrame(loop); else raf = 0; }

    function emit(type, extra) {
      var d = { type: type, video: id, time: rel(video.currentTime), duration: duration(), watched: duration() ? Math.min(1, rel(maxSeen) / duration()) : 0 };
      if (extra) for (var k in extra) d[k] = extra[k];
      root.dispatchEvent(new CustomEvent('fdplayer', { bubbles: true, detail: d }));
    }

    function play() {
      if (activePause) { nudge(); return; }
      started = true; root.classList.add('pl-started'); big.hidden = true;
      if (clip && (video.currentTime < clip.start || video.currentTime >= clip.end - 0.1)) video.currentTime = clip.start;
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function (err) {
        if (err && err.name === 'NotAllowedError') {
          video.muted = true;
          var p2 = video.play();
          if (p2 && p2.then) p2.then(function () { blocked.hidden = false; setMute(); }).catch(function () { setPlayIcon(); });
        }
      });
      emit('play');
    }
    function toggle() { if (video.paused || video.ended) play(); else video.pause(); }
    function seek(t) {
      if (activePause) return;
      var lo = clip ? clip.start : 0, hi = clip ? clip.end - 0.05 : (dur || 1e9);
      video.currentTime = Math.max(lo, Math.min(hi, t));
      if (!started) { started = true; root.classList.add('pl-started'); big.hidden = true; }
      tick();
    }
    function setMute() {
      bMute.innerHTML = svg(video.muted ? 'mute' : 'vol');
      bMute.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Mute');
      bMute.setAttribute('data-tip', video.muted ? 'Turn sound on' : 'Mute');
    }
    function setCaps(on) { capsOn = on; bCC.setAttribute('aria-pressed', on ? 'true' : 'false'); root.classList.toggle('pl-nocc', !on); capBox._t = null; drawCaption(); live.textContent = on ? 'Captions on' : 'Captions off'; }
    function setTr(on) {
      if (!trBox) return;
      trBox.hidden = !on; bTr.setAttribute('aria-pressed', on ? 'true' : 'false'); root.classList.toggle('pl-tr-open', on);
      if (on) { curLine = -1; drawTranscript(); }
    }
    function setQs(on) { qsOn = on; bQ.setAttribute('aria-checked', on ? 'true' : 'false'); }
    function isFs() { return document.fullscreenElement === main || document.webkitFullscreenElement === main; }
    function toggleFs() {
      if (isFs()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      var req = main.requestFullscreen || main.webkitRequestFullscreen;
      if (req) { try { var p = req.call(main); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed */ } }
    }
    function onFs() {
      var on = isFs();
      root.classList.toggle('pl-fs-on', on); placeCaptions();
      bFs.innerHTML = svg(on ? 'fsx' : 'fs'); bFs.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); bFs.setAttribute('data-tip', on ? 'Exit full screen' : 'Full screen');
    }
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    function goChapter(i) { if (!chapters[i]) return; seek(chapters[i].start + 0.01); live.textContent = 'Chapter ' + (i + 1) + ': ' + chapters[i].title; }

    /* ---------- your turn ---------- */
    function centre() {
      if (!yt.open) return;
      var r = screen.getBoundingClientRect();
      function edge(mid, size, limit) {
        return Math.max(12, Math.min(mid - size / 2, limit - size - 12)) + 'px';
      }
      yt.style.top = edge(r.top + r.height / 2, yt.offsetHeight, innerHeight);
      yt.style.left = edge(r.left + r.width / 2, yt.offsetWidth, innerWidth);
    }
    new ResizeObserver(centre).observe(yt);
    window.addEventListener('resize', centre);
    document.addEventListener('fullscreenchange', centre);
    function nudge() {
      if (!activePause || activePause.answered) return;
      yt.querySelector('.pl-hint').textContent = 'Answer to keep watching.';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        yt.animate([{outline:'0 solid transparent'}, {outline:'5px solid var(--ember)'}, {outline:'0 solid transparent'}], 300);
    }
    yt.addEventListener('cancel', function (e) { e.preventDefault(); nudge(); });
    yt.addEventListener('click', function (e) { if (e.target === yt) {
      var r = yt.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) nudge();
    } });
    yt.addEventListener('keydown', function (e) {
      if ((e.key === ' ' && e.target.tagName !== 'BUTTON') || e.key.toLowerCase() === 'k') { e.preventDefault(); nudge(); }
      if (e.key !== 'Tab') return;
      var buttons = yt.querySelectorAll('button:not([hidden]):enabled');
      var first = buttons[0], last = buttons[buttons.length - 1];
      if (e.shiftKey && (e.target === first || e.target.tagName !== 'BUTTON')) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
    });
    function firePause(p) {
      p.fired = true; activePause = p;
      video.pause();
      try { video.currentTime = p.time; } catch (e) { /* not seekable yet */ }
      closeMenus(false);
      toggleSettings(false);
      if (!keysPop.hidden) closeKeys();
      root.classList.add('pl-asking');
      screen.inert = bar.inert = true;
      yt.querySelector('.pl-yt-tag').textContent = 'Video paused · Question ' + (pauses.indexOf(p) + 1) + ' of ' + pauses.length;
      yt.querySelector('.pl-hint').textContent = '';
      var q = yt.querySelector('.pl-yt-q'); q.textContent = p.txt.q;
      var box = yt.querySelector('.pl-yt-opts'); box.innerHTML = '';
      var readyAt;
      p.txt.opts.forEach(function (o, i) {
        var b = el('button', 'pl-opt', '<span class="l" aria-hidden="true">' + 'ABC'.charAt(i) + '</span><span class="tx">' + esc(o.text) + '</span>'); b.type = 'button';
        var early = false;
        b.addEventListener('pointerdown', function () { early = performance.now() < readyAt; });
        b.addEventListener('click', function (event) {
          if (event.detail && (early || performance.now() < readyAt)) return;
          answer(p, i);
        });
        box.appendChild(b);
      });
      var fb = yt.querySelector('.pl-yt-fb'); fb.textContent = ''; fb.className = 'pl-yt-fb';
      yt.querySelector('.pl-yt-cont').hidden = true;
      yt.showModal(); readyAt = performance.now() + 600;
      yt.scrollTop = 0;
      centre();
      q.focus({preventScroll:true});
      emit('pause', { pause: p.id });
    }
    function answer(p, i, viaHot) {
      if (p.answered) return;
      var o = p.txt.opts[i], ok = !!o.correct;
      p.answered = true;
      Array.prototype.forEach.call(yt.querySelectorAll('.pl-opt'), function (b, k) {
        b.disabled = true; b.setAttribute('aria-disabled', 'true');
        if (k === i) b.setAttribute('aria-pressed','true');
        if (p.txt.opts[k].correct) {
          b.classList.add('right');
          b.insertAdjacentHTML('beforeend','<span class="mk" aria-hidden="true">' + svg('check',18) + '</span>');
        } else if (k === i) b.classList.add('wrong');
      });
      yt.querySelector('.pl-hint').textContent = '';
      var fb = yt.querySelector('.pl-yt-fb');
      fb.className = 'pl-yt-fb ' + (ok ? 'ok' : 'no');
      fb.innerHTML = '<span aria-hidden="true" class="verdict">' + (ok ? '✓' : '!') + '</span>' +
        '<span class="sr">' + (ok ? 'Correct' : 'Not correct') + '</span> ' + esc(ok ? p.txt.right : p.txt.wrong);
      var cont = yt.querySelector('.pl-yt-cont'); cont.hidden = false;
      emit('answer', { pause: p.id, correct: ok, choice: i, hotspot: !!viaHot });
      centre(); cont.focus();
    }
    yt.querySelector('.pl-yt-cont').addEventListener('click', function () {
      var p = activePause; activePause = null;
      if (p) p.answered = false;
      yt.close(); screen.inert = bar.inert = false; root.classList.remove('pl-asking');
      bPlay.focus();
      video.currentTime = p ? p.time + 0.05 : video.currentTime;
      play();
    });

    /* ---------- events ---------- */
    video.addEventListener('loadedmetadata', function () {
      dur = video.duration || tEnd;
      range.max = '100';
      drawSegs(); drawTime();
      if (clip && video.currentTime < clip.start) video.currentTime = clip.start;
    });
    video.addEventListener('play', function () { if (activePause) { video.pause(); return; } setPlayIcon(); if (!raf) raf = requestAnimationFrame(loop); });
    video.addEventListener('pause', function () { setPlayIcon(); tick(); });
    video.addEventListener('timeupdate', function () { tick(); if (Math.round(video.currentTime) % 10 === 0) emit('progress'); });
    video.addEventListener('ended', onEnded);
    video.addEventListener('seeking', function () {
      var t = video.currentTime;
      pauses.forEach(function (p) { if (p === activePause) return; if (t < p.time - 0.3) p.fired = false; else if (t > p.time + 0.6) p.fired = true; });
      tick();
    });
    video.addEventListener('volumechange', setMute);
    video.addEventListener('click', toggle);
    function onEnded() { setPlayIcon(); root.classList.add('pl-ended'); maxSeen = Math.max(maxSeen, clip ? clip.end : video.duration || 0); emit('ended'); live.textContent = 'The video has ended.'; }

    big.addEventListener('click', function () { play(); bPlay.focus(); });
    bPlay.addEventListener('click', toggle);
    bBack.addEventListener('click', function () { seek(video.currentTime - 10); live.textContent = 'Back 10 seconds, ' + fmt(rel(video.currentTime)); });
    bMute.addEventListener('click', function () { video.muted = !video.muted; blocked.hidden = true; });
    blocked.addEventListener('click', function () { video.muted = false; blocked.hidden = true; bPlay.focus(); if (video.paused) play(); });
    bCC.addEventListener('click', function () { setCaps(!capsOn); });
    bTr.addEventListener('click', function () { setTr(trBox.hidden); toggleSettings(false, true); });
    bQ.addEventListener('click', function () { setQs(!qsOn); live.textContent = qsOn ? 'The video will pause for questions.' : 'The video will not pause for questions.'; });
    bFs.addEventListener('click', toggleFs);

    /* seek bar */
    range.addEventListener('input', function () { range._drag = true; seek(t0 + (+range.value / 100) * duration()); showTip(+range.value / 100); });
    range.addEventListener('change', function () { range._drag = false; });
    range.addEventListener('keydown', function (e) {
      var k = e.key, d = 0;
      if (k === 'ArrowRight' || k === 'ArrowUp') d = 5; else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -5;
      else if (k === 'PageUp') d = 30; else if (k === 'PageDown') d = -30;
      else if (k === 'Home') { e.preventDefault(); seek(t0); showTip(0); return; } else if (k === 'End') { e.preventDefault(); seek(t0 + duration() - 0.2); return; }
      if (d) { e.preventDefault(); e.stopPropagation(); seek(video.currentTime + d); showTip(rel(video.currentTime) / (duration() || 1)); }
    });
    range.addEventListener('focus', function () { showTip(rel(video.currentTime) / (duration() || 1)); });
    range.addEventListener('blur', function () { tip.hidden = true; range._drag = false; });
    seekWrap.addEventListener('mousemove', function (e) { var r = seekWrap.getBoundingClientRect(); showTip(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); });
    seekWrap.addEventListener('mouseleave', function () { if (document.activeElement !== range) tip.hidden = true; });
    function showTip(f) {
      var d = duration(); if (!d) return;
      var t = f * d, txt = fmt(t);
      if (chapters.length) { var k = chapterAt(t + t0); txt += ' · ' + chapters[k].title; }
      tip.textContent = txt; tip.hidden = false;
      var w = seekWrap.clientWidth, tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(w - tw, f * w - tw / 2)) + 'px';
    }

    /* menus */
    function openMenu(btn, menu) {
      closeMenus();
      menu.hidden = false; btn.setAttribute('aria-expanded', 'true');
      if (btn === bSpeed) toggleSettings(false);
      var br = (btn === bSpeed ? more : btn).getBoundingClientRect(), mr = main.getBoundingClientRect();
      menu.style.right = Math.max(8, mr.right - br.right) + 'px';
      menu.style.bottom = (mr.bottom - br.top + 6) + 'px';
      var items = menu.querySelectorAll('button');
      var cur = menu.querySelector('[aria-checked="true"], .now') || items[0];
      if (cur) cur.focus();
      menu._btn = btn;
    }
    function closeMenus(back) {
      [speedMenu, chapMenu].forEach(function (m) { if (!m.hidden) { m.hidden = true; m._btn.setAttribute('aria-expanded', 'false'); if (back) (m._btn === bSpeed ? more : m._btn).focus(); } });
    }
    function menuKeys(menu) {
      menu.addEventListener('keydown', function (e) {
        var items = Array.prototype.slice.call(menu.querySelectorAll('button')), i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenus(true); }
        else if (e.key === 'Tab') { closeMenus(false); }
        e.stopPropagation();
      });
    }
    menuKeys(speedMenu); menuKeys(chapMenu);
    bSpeed.addEventListener('click', function () { if (speedMenu.hidden) openMenu(bSpeed, speedMenu); else closeMenus(true); });
    bChap.addEventListener('click', function () { if (chapMenu.hidden) openMenu(bChap, chapMenu); else closeMenus(true); });
    speedMenu.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var r = +b.getAttribute('data-r'); video.playbackRate = r;
      Array.prototype.forEach.call(speedMenu.querySelectorAll('button'), function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      var lbl = (r === 1 ? '1' : String(r)) + '×';
      bSpeed.querySelector('.v').textContent = lbl; bSpeed.setAttribute('aria-label', 'Speed, ' + lbl);
      closeMenus(true);
    });
    chapMenu.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      closeMenus(false); goChapter(+b.getAttribute('data-i')); bChap.focus(); if (video.paused && started) play();
    });
    document.addEventListener('click', function (e) {
      if (!speedMenu.hidden && !speedMenu.contains(e.target) && e.target.closest('.pl-speed') !== bSpeed) closeMenus(false);
      if (!chapMenu.hidden && !chapMenu.contains(e.target) && e.target.closest('.pl-chap') !== bChap) closeMenus(false);
    });

    /* shortcuts popover */
    function openKeys() { toggleSettings(false); keysPop.hidden = false; bKeys.setAttribute('aria-expanded', 'true'); keysPop.querySelector('.pl-pop-x').focus(); }
    function closeKeys() { keysPop.hidden = true; bKeys.setAttribute('aria-expanded', 'false'); more.focus(); }
    bKeys.addEventListener('click', function () { if (keysPop.hidden) openKeys(); else closeKeys(); });
    keysPop.querySelector('.pl-pop-x').addEventListener('click', closeKeys);
    keysPop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeKeys(); } });
    keysPop.addEventListener('focusout', function (e) { if (!keysPop.contains(e.relatedTarget) && e.relatedTarget !== bKeys && !keysPop.hidden) { keysPop.hidden = true; bKeys.setAttribute('aria-expanded', 'false'); } });

    /* transcript: jump and search */
    if (trList) {
      trList.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var c = lines[+b.getAttribute('data-i')];
        seek(c.start + 0.02);
        if (video.paused && !activePause) play();
      });
      trSearch.addEventListener('input', function () {
        var q = trSearch.value.trim().toLowerCase(), hits = 0;
        trItems.forEach(function (it) {
          var raw = it.raw, i = q ? raw.toLowerCase().indexOf(q) : -1;
          var show = !q || i >= 0; it.li.hidden = !show; if (q && show) hits++;
          it.tx.innerHTML = q && i >= 0 ? esc(raw.slice(0, i)) + '<mark>' + esc(raw.slice(i, i + q.length)) + '</mark>' + esc(raw.slice(i + q.length)) : esc(raw);
        });
        Array.prototype.forEach.call(trList.querySelectorAll('.pl-trch'), function (h) { h.hidden = !!q; });
        trCount.textContent = q ? (hits === 1 ? '1 line matches.' : hits + ' lines match.') : '';
      });
    }

    /* keyboard shortcuts while the player has focus */
    root.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var tg = e.target, k = e.key;
      if (tg === trSearch) { if (k === 'Escape' && trSearch.value) { trSearch.value = ''; trSearch.dispatchEvent(new Event('input')); } return; }
      if (k === 'Escape') { if (!settings.hidden) { e.preventDefault(); toggleSettings(false, true); } if (!keysPop.hidden) { closeKeys(); e.preventDefault(); } return; }
      if (activePause && tg.closest && tg.closest('.pl-yt')) return;
      var onBtn = tg.tagName === 'BUTTON';
      if ((k === ' ' && !onBtn && tg !== range) || k === 'k' || k === 'K') { e.preventDefault(); if (!activePause) toggle(); return; }
      if (tg === range) return;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { if (onBtn && tg.closest('.pl-menu, .pl-tr')) return; e.preventDefault(); seek(video.currentTime + (k === 'ArrowLeft' ? -5 : 5)); return; }
      if (k === 'c' || k === 'C') { e.preventDefault(); setCaps(!capsOn); return; }
      if (k === 'f' || k === 'F') { e.preventDefault(); toggleFs(); return; }
      if ((k === 't' || k === 'T') && trBox) { e.preventDefault(); setTr(trBox.hidden); live.textContent = trBox.hidden ? 'Transcript closed' : 'Transcript open'; return; }
      if (/^[1-9]$/.test(k) && chapters.length && +k <= chapters.length) { e.preventDefault(); goChapter(+k - 1); if (video.paused && started && !activePause) play(); }
    });

    setPlayIcon(); setMute(); drawSegs(); drawTime();
    var api = {
      ready: true, data: data, video: video, root: root,
      play: play, pause: function () { video.pause(); }, seek: seek, goChapter: goChapter, setCaptions: setCaps, setTranscript: setTr, setPauses: setQs,
      state: function () { return { t: rel(video.currentTime), d: duration(), paused: video.paused, caps: capsOn, transcript: trBox ? !trBox.hidden : false, pauses: qsOn, asking: activePause ? activePause.id : null, chapter: chapters.length ? chapterAt(video.currentTime) + 1 : 0, rate: video.playbackRate, watched: duration() ? rel(maxSeen) / duration() : 0 }; }
    };
    root._fd = api;
    return api;
  }

  window.FDPlayer = { mount: mount, all: function () { return Array.prototype.map.call(document.querySelectorAll('.player[data-video]'), mount); } };
  document.addEventListener('DOMContentLoaded', function () { window.FDPlayer.all(); });
  if (document.readyState !== 'loading') window.FDPlayer.all();
})();
