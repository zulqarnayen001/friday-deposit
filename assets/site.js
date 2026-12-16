/* The Friday deposit: one script for every page.
   Page nav on small screens, the course (one section at a time, rail, deep links,
   progress in localStorage, results from the practice frames, reports to a SCORM wrapper when there is one),
   the staying-current stepper and before/after slider, and the help article's "Was this helpful?". */
(function () {
  'use strict';
  const inputMode = keyboard => document.documentElement.classList.toggle('by-key', keyboard);
  document.addEventListener('pointerdown', () => inputMode(false), true);
  document.addEventListener('keydown', () => inputMode(true), true);
  var byId = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = window.FD_DATA || {};
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } return v; }

  /* ---------- page nav on small screens ---------- */
  var nb = byId('navBtn'), pn = byId('pnav');
  if (nb && pn) {
    nb.addEventListener('click', function () {
      var open = nb.getAttribute('aria-expanded') !== 'true';
      nb.setAttribute('aria-expanded', open ? 'true' : 'false'); pn.classList.toggle('open', open);
      if (open) { var a = pn.querySelector('a'); if (a) a.focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pn.classList.contains('open')) { pn.classList.remove('open'); nb.setAttribute('aria-expanded', 'false'); nb.focus(); } });
    document.addEventListener('click', function (e) { if (pn.classList.contains('open') && !pn.contains(e.target) && !nb.contains(e.target)) { pn.classList.remove('open'); nb.setAttribute('aria-expanded', 'false'); } });
  }

  /* ---------- wide tables that scroll sideways on small screens can be reached and scrolled from the keyboard ---------- */
  function scrollers() {
    all('.mapmini, .cmapwrap').forEach(function (el) {
      var wide = el.scrollWidth > el.clientWidth + 1;
      if (wide) { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Content map (scrolls sideways)'); }
      else { el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label'); }
    });
  }
  scrollers(); window.addEventListener('resize', scrollers);

  /* ---------- practice: a poster card in the page, the practice itself in a full-window theatre (loaded only on Start) ---------- */
  var hasSim = !D.has || D.has.sim !== false;
  var TH = null;            // { el, frame, mode, opener, src }
  function inertOthers(on) {
    Array.prototype.forEach.call(document.body.children, function (c) {
      if (c.id === 'theatre' || c.tagName === 'SCRIPT') return;
      if (on) { if (!c.hasAttribute('inert')) { c.setAttribute('inert', ''); c.setAttribute('data-th-inert', ''); } }
      else if (c.hasAttribute('data-th-inert')) { c.removeAttribute('inert'); c.removeAttribute('data-th-inert'); }
    });
  }
  function theatreEl() {
    var t = byId('theatre'); if (t) return t;
    t = document.createElement('div');
    t.id = 'theatre'; t.className = 'theatre'; t.hidden = true;
    t.setAttribute('role', 'dialog'); t.setAttribute('aria-modal', 'true');      // its name (the practice's) is set on open
    t.innerHTML = '<span class="th-guard" tabindex="0" data-g="start"></span>' +
      '<div class="th-bar">' +
      '<button type="button" class="th-btn th-back"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Back to the course</button>' +
      '<span class="th-title"></span>' +
      '<button type="button" class="th-btn th-fs"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span class="lab">Full screen</span></button>' +
      '</div><div class="th-stage"></div><span class="th-guard" tabindex="0" data-g="end"></span>';
    document.body.appendChild(t);
    var fs = t.querySelector('.th-fs');
    if (!(t.requestFullscreen || t.webkitRequestFullscreen)) fs.hidden = true;
    fs.addEventListener('click', function () {
      var on = document.fullscreenElement || document.webkitFullscreenElement;
      if (on) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      var req = t.requestFullscreen || t.webkitRequestFullscreen;
      try { var p = req.call(t); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed here */ }
    });
    t.querySelector('.th-back').addEventListener('click', function () { closeTheatre(); });
    all('.th-guard', t).forEach(function (g) {
      g.addEventListener('focus', function () {
        if (g.getAttribute('data-g') === 'end') { var f = t.querySelector('.th-bar button:not([hidden])'); if (f) f.focus(); }
        else if (TH && TH.frame) TH.frame.focus(); else t.querySelector('.th-bar button:not([hidden])').focus();
      });
    });
    return t;
  }
  function openTheatre(mode, opener, extra, srcOverride) {
    var card = document.querySelector('.pcard[data-mode="' + mode + '"]'); if (!card) return;
    if (!hasSim && !srcOverride) {
      var b = card.querySelector('.pc-body');
      if (!card.querySelector('.wait')) b.insertAdjacentHTML('beforeend', '<p class="wait" role="status"><b>The practice is being built.</b> It will appear here as soon as it is ready.</p>');
      return;
    }
    var t = theatreEl();
    if (TH) closeTheatre(true);
    var src = srcOverride || (card.getAttribute('data-src') + (extra || ''));
    t.setAttribute('aria-label', card.getAttribute('data-name'));
    t.querySelector('.th-title').textContent = card.closest('.unit').querySelector('h2').textContent;
    var f = document.createElement('iframe');
    f.title = card.getAttribute('data-name'); f.setAttribute('allow', 'autoplay; fullscreen');
    t.querySelector('.th-back').hidden = false;
    f.addEventListener('load', function () { t.querySelector('.th-back').hidden = false; });
    if (!srcOverride && document.documentElement.classList.contains('by-key')) src += '&keyboard=1';
    f.src = src;
    var stage = t.querySelector('.th-stage'); stage.innerHTML = ''; stage.appendChild(f);
    TH = { el: t, frame: f, mode: mode, opener: opener || card.querySelector('.pc-go') };
    document.documentElement.classList.add('th-open');
    t.hidden = false; inertOthers(true);
    f.focus();
  }
  function closeTheatre(quiet) {
    if (!TH) return;
    var t = TH.el, op = TH.opener;
    if (document.fullscreenElement === t) { try { document.exitFullscreen(); } catch (e) { /* gone */ } }
    var st = t.querySelector('.th-stage'); st.innerHTML = '';          // unloads the practice, so its voice stops
    t.hidden = true; inertOthers(false);
    document.documentElement.classList.remove('th-open');
    TH = null;
    if (!quiet && op) {
      var next = op.closest('.pcard') && op.closest('.pcard').querySelector('.pc-next:not([hidden])');
      (next && !next.classList.contains('link') ? next : op).focus();
    }
  }
  all('.pc-go').forEach(function (b) {
    b.addEventListener('click', function () { openTheatre(b.closest('.pcard').getAttribute('data-mode'), b); });
  });
  /* a message counts only if it comes from the practice frame this page opened, on this page's own origin
     (from file:// Chrome reports the origin as "null") */
  function fromFrame(e) {
    if (!TH || !TH.frame || !e.source || e.source !== TH.frame.contentWindow) return false;
    return e.origin === location.origin || (location.protocol === 'file:' && (e.origin === 'null' || e.origin === 'file://'));
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d !== 'object' || d.fdCourse !== true || d.type !== 'close' || !fromFrame(e)) return;
    inputMode(!!d.keyboard);
    var dest = d.advance && TH.completed && TH.mode === d.mode ? (d.mode === 'try' ? 'own' : 'keep') : null;
    closeTheatre(!!dest);
    if (dest) {
      history.pushState(null,'','#'+dest);
      window.FDCourse.show(dest,true);
    }
  });
  window.FDTheatre = { open: function (mode, extra, src) { openTheatre(mode, null, extra, src); }, close: function () { closeTheatre(); },
    current: function () { return TH ? { mode: TH.mode, frame: TH.frame } : null; }, fromFrame: fromFrame };
  function setStatus(id, text, ok) { var s = byId(id); if (!s || s.textContent === text) return; s.textContent = text; s.className = s.className.replace(/\s*\bok\b/, '') + (ok ? ' ok' : ''); }

  /* ---------- course ---------- */
  var course = byId('content') && document.body.classList.contains('coursepage');
  if (course) (function () {
    var ORDER = ['check', 'watch', 'try', 'own', 'keep', 'update'];
    var MAIN = ['check', 'watch', 'try', 'own', 'keep'];
    var KEY = 'fdCourse';
    var S = store(KEY) || {};
    S.done = S.done || {}; S.sc = S.sc || [null, null, null];
    S.attempt = S.attempt || 1;            // the scored practice's attempt: +1 when it starts again after a result, unchanged by Fix it
    function save() { store(KEY, S); report('progress'); drawRail(); }
    var inFrame = window.parent && window.parent !== window;
    function report(type, extra) {
      if (!inFrame) return;
      var o = S.own ? { score: S.own.score, passed: S.own.passed === true, ledger: S.own.ledger === true } : null;
      var d = { fdCourse: true, type: type, location: S.last || 'check', done: S.done, own: o, sc: S.sc, attempt: S.attempt };
      if (extra) for (var k in extra) d[k] = extra[k];
      try { window.parent.postMessage(d, '*'); } catch (e) { /* no parent */ }
    }

    var links = all('.rail a'), parts = byId('parts'), rail = byId('partList');
    var track = document.querySelector('.course-track span'), marker = rail.querySelector('.rail-marker');
    var seen = {};
    function positionMarker() {
      var current = rail.querySelector('a[aria-current]');
      marker.hidden = !current;
      if (!current || !current.offsetHeight) return;
      marker.style.height = current.offsetHeight + 'px';
      marker.style.transform = 'translateY(' + (current.getBoundingClientRect().top - rail.getBoundingClientRect().top) + 'px)';
    }
    new ResizeObserver(positionMarker).observe(rail);
    function expand(open) {
      parts.setAttribute('aria-expanded', String(open));
      rail.classList.toggle('open', open);
      drawRail();
    }
    parts.onclick = function () { expand(!rail.classList.contains('open')); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && rail.classList.contains('open')) { expand(false); parts.focus(); }
    });
    function drawRail() {
      links.forEach(function (a) {
        var k = a.getAttribute('data-k'), on = !!S.done[k] && (k !== 'own' && k !== 'keep' || !!S.own?.passed);
        a.classList.toggle('done', on);
        var sr = a.querySelector('.sr'); if (!sr) { sr = document.createElement('span'); sr.className = 'sr'; a.appendChild(sr); }
        sr.textContent = on ? ' (done)' : '';
        var forward = document.querySelector('.unit:not([hidden]) a:not([hidden])[href="#' + k + '"]');
        if (k === 'watch' && S.last === 'check' && at === 2 && next && !next.hidden) forward = next;
        if (S.last === k || (forward && !rail.classList.contains('open'))) a.removeAttribute('href');
        else a.href = '#' + k;
      });
      track.style.transform = 'scaleX(' + MAIN.filter(function (k) {return S.done[k] && (k !== 'own' && k !== 'keep' || S.own?.passed);}).length / MAIN.length + ')';
      positionMarker();
      var part = MAIN.indexOf(S.last) + 1;
      parts.textContent = byId('progText').textContent = part ? 'Part ' + part + ' of 5' : 'What changed in 12.4';
    }
    function show(id, focus) {
      if (ORDER.indexOf(id) < 0) id = 'check';
      expand(false);
      all('.unit video').forEach(function (v) { if (v.closest('.unit').id !== id) v.pause(); });
      ORDER.forEach(function (k) { byId(k).hidden = k !== id; });
      links.forEach(function (a) { if (a.getAttribute('data-k') === id) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
      document.querySelector('.welcome').classList.toggle('compact',id !== 'check');
      if (!seen[id] && (id === 'try' || id === 'own')) {
        seen[id] = true;
        var photo = byId(id).querySelector('.pc-pic img');
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
          photo.animate([{transform:'scale(1)'},{transform:'scale(1.04)'}],{duration:3000,easing:'ease-out',fill:'forwards'});
      }
      S.last = id; S.visited = S.visited || {}; S.visited[id] = true;
      if (id === 'keep') closing();
      if (id === 'keep' && S.done.keep !== true && S.ask) S.done.keep = true;
      save();
      if (window.FDTheatre && window.FDTheatre.current()) window.FDTheatre.close();
      if (focus) {
        var h = byId('h-' + id);
        window.scrollTo(0, 0);
        if (h) h.focus({ preventScroll: true });
      }
    }
    function fromHash() { var h = (location.hash || '').slice(1); return ORDER.indexOf(h) >= 0 ? h : null; }
    window.addEventListener('hashchange', function () { var h = fromHash(); if (h) show(h, true); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a) return;
      var h = a.getAttribute('href').slice(1);
      if (ORDER.indexOf(h) < 0) return;
      e.preventDefault();
      if (location.hash !== '#' + h) history.pushState(null, '', '#' + h);
      show(h, 'top');
    });
    window.addEventListener('popstate', function () { show(fromHash() || 'check', true); });

    var qs = all('.scq'), at = 0, next = byId('scNext');
    function drawSc() {
      qs.forEach(function (q, i) {
        q.hidden = i !== at;
        if (typeof S.sc[i] === 'boolean') {
          var truth = q.dataset.ok === 'true';
          feedback(q, i, String(S.sc[i] === truth));
        }
      });
      byId('scCount').textContent = 'Statement ' + (at + 1) + ' of ' + qs.length;
      next.hidden = typeof S.sc[at] !== 'boolean';
      next.textContent = at === 2 ? 'Continue to Watch' : 'Next statement';
      drawRail();
      var score = byId('scScore');
      score.hidden = at !== 2 || next.hidden;
      if (!score.hidden) {
        score.textContent = 'You got ' + S.sc.filter(Boolean).length + ' of 3.';
        if (!S.done.check) { S.done.check = true; save(); }
      }
    }
    function feedback(q, i, pick) {
      var ok = q.getAttribute('data-ok'), right = pick === ok;
      all('button[data-a]', q).forEach(function (b) { b.disabled = true; b.classList.toggle('wrong', !right && b.dataset.a === pick); b.setAttribute('aria-pressed', b.getAttribute('data-a') === pick ? 'true' : 'false'); });
      var fb = q.querySelector('.fb');
      fb.className = 'fb' + (right ? '' : ' no');
      fb.innerHTML = '<span class="mk"><span aria-hidden="true">' + (right ? '✓' : '!') +
        '</span><span class="sr">' + (right ? 'Correct' : 'Not correct') + '</span></span>';
      var b = document.createElement('b'); b.textContent = ok === 'true' ? 'True. ' : 'False. ';
      fb.appendChild(b); fb.appendChild(document.createTextNode(q.getAttribute('data-why')));
    }
    qs.forEach(function (q, i) {
      all('button[data-a]', q).forEach(function (b) {
        b.addEventListener('click', function () {
          var pick = b.getAttribute('data-a');
          S.sc[i] = pick === q.getAttribute('data-ok'); save();
          drawSc(); next.focus();
        });
      });
    });
    next.onclick = function () {
      if (at === 2) { history.pushState(null, '', '#watch'); show('watch', 'top'); return; }
      at++; drawSc();
      var q = qs[at].querySelector('.q'); q.tabIndex = -1; q.focus();
    };
    drawSc();

    function videoActions() {
      document.querySelector('#watch [data-next]').classList.toggle('ghost',!S.done.watch);
      document.querySelector('#update .pc-go').classList.toggle('ghost',!S.updVideo && !S.updPractice);
    }
    videoActions();
    document.addEventListener('fdplayer', function (e) {
      var d = e.detail, main = e.target.closest('#watch'), update = e.target.closest('#update');
      if (!main && !update) return;
      if (main) {
        var chapters = window.FD_DATA.media[d.video].chapters;
        if (!S.done.watch && (d.type === 'ended' || d.time >= chapters[chapters.length-1].start)) {
          S.done.watch = true; save();
        }
      } else if (d.type === 'ended') {
        S.updVideo = true; S.done.update = true; save();
      }
      videoActions();
      if (d.type === 'ended' && !document.fullscreenElement && !document.webkitFullscreenElement)
        (main || update).querySelector(main ? '[data-next]' : '.pc-go').scrollIntoView({block:'nearest'});
    });

    /* 3, 4 and the update · messages from the practice in the theatre, only from the frame this page opened */
    var cardFor = { 'try': 'try', 'do': 'do', 'new': 'new' };
    function ownLine() {
      var o = S.own; if (!o) return '';
      var led = o.ledger === true ? ' The ledger matched the bank.' : o.ledger === false ? ' The ledger didn\'t match the bank.' : '';
      return (o.passed ? 'Passed. ' : 'Not yet. ') + 'Your result: ' + o.score + ' of 100.' + led;
    }
    function drawCard(mode, text) {
      var card = document.querySelector('.pcard[data-mode="' + mode + '"]'); if (!card) return;
      var r = card.querySelector('.pc-res'), go = card.querySelector('.pc-go');
      if (r && r.textContent !== text) {
        r.textContent = text;
        if (mode !== 'new') {
          var portrait = document.createElement('img');
          portrait.src='sim/img/carmen.jpg'; portrait.alt=''; portrait.width=46; portrait.height=46;
          r.prepend(portrait);
        }
      }
      card.classList.toggle('done', !!text);
      var forward = card.querySelector('.pc-next');
      var retry = mode === 'do' && !S.own.passed;
      card.classList.toggle('retry',retry);
      if (forward) {
        forward.hidden = !text;
        forward.classList.toggle('link',retry);
        if (retry) go.after(forward); else go.before(forward);
      }
      go.classList.toggle('link', !!text && !retry);
      if (mode === 'new') videoActions();
      go.querySelector('svg').style.display = text ? 'none' : '';
      go.lastChild.textContent = retry ? 'Try Monday again' : mode === 'new' ? 'Open it again' : 'Try it again';
      drawRail();
    }
    window.addEventListener('message', function (e) {
      var d = e.data; if (!d || typeof d !== 'object' || !d.mode || !cardFor[d.mode]) return;
      var cur = window.FDTheatre.current();
      if (!cur || cur.mode !== d.mode || !window.FDTheatre.fromFrame(e)) return;
      if (typeof d.done === 'boolean') {
        TH.completed = d.done && d.passed === true;
        TH.el.querySelector('.th-back').hidden = d.done && !d.passed && d.matches;
      }
      if (d.mode === 'try') {
        if (d.done) { S.done['try'] = true; save(); drawCard('try', "Done. You recorded Friday's deposit with Carmen."); }
      } else if (d.mode === 'do' && d.started) {
        if (S.resultFor === S.attempt) { S.attempt++; save(); }       // Try again (or Open it again) after a result: a new attempt
      } else if (d.mode === 'do' && d.done) {
        var n = Math.min(100, Math.max(0, Math.round(Number(d.score)) || 0));
        var led = d.ledgerMatches === true || d.ledger === true || d.matches === true;     // always a real boolean
        S.own = { score: n, passed: d.passed === true, ledger: led, checks: Array.isArray(d.checks) ? d.checks : [], at: Date.now() };
        S.resultFor = S.attempt;
        S.done.own = true; save();
        drawCard('do', ownLine());
        report('result', { score: n, passed: S.own.passed, checks: S.own.checks, attempt: S.attempt });
      } else if (d.mode === 'new') {
        if (d.done) { S.updPractice = true; S.done.update = true; save(); drawCard('new', 'Completed.'); }
      }
    });
    if (S.own) drawCard('do', ownLine());
    if (S.done['try']) drawCard('try', "Done. You recorded Friday's deposit with Carmen.");
    if (S.updPractice) drawCard('new', 'Completed.');

    var goal = document.querySelector('#keep .closing-goal');
    var passedGoal = goal.innerHTML;
    function closing() {
      var o = S.own;
      goal.classList.toggle('pending',!o?.passed);
      if (o?.passed) { goal.innerHTML = passedGoal; return; }
      goal.innerHTML = '<h3>One thing left</h3><p></p><a class="btn" href="#own"></a>';
      goal.querySelector('p').textContent = o
        ? "Your Monday ended at " + o.score + " of 100" + (o.ledger ? "" : ", and the ledger didn't match the bank") +
          ". To finish the course you need 80 or more and a ledger that matches the bank."
        : "You haven't done On your own yet. It's the part where you handle a Monday without a coach.";
      goal.querySelector('a').textContent = o ? 'Try Monday again' : 'Go to On your own';
    }

    var askBtns = all('#ask button[data-v]');
    function drawAsk() {
      var reply = byId('askMsg');
      if (S.ask === 'notyet') reply.innerHTML = 'Thanks for saying so. <a href="#own">Run Monday again</a>, or go back to <a href="#try">Try it with the coach</a>.';
      else reply.textContent = S.ask === 'yes' ? 'Good. The job aid is there for the day you need it.' :
        S.ask === 'mostly' ? "That's normal after one run. Keep the job aid beside you for the first few." : '';
      askBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === S.ask ? 'true' : 'false'); }); }
    askBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        S.ask = b.getAttribute('data-v'); S.done.keep = true; drawAsk(); save();
        report('ask', { answer: S.ask });
      });
    });
    drawAsk();

    /* inside an LMS: the SCORM wrapper sends back what it saved last time, so progress follows the learner */
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!inFrame || e.source !== window.parent || !d || d.fdScorm !== true || d.type !== 'restore') return;
      var r = d.state;
      if (r && typeof r === 'object') {
        var had = Object.keys(S.done).length;
        if (!had) {
          if (r.done && typeof r.done === 'object') S.done = r.done;
          if (Array.isArray(r.sc)) S.sc = r.sc;
          if (r.own && typeof r.own === 'object') { S.own = { score: Number(r.own.score) || 0, passed: r.own.passed === true, ledger: r.own.ledger === true }; drawCard('do', ownLine()); }
          if (Number.isInteger(r.attempt) && r.attempt >= 1) { S.attempt = r.attempt; S.resultFor = r.attempt; }
          if (r.done && r.done['try']) drawCard('try', "Done. You recorded Friday's deposit with Carmen.");
          drawSc(); drawAsk(); closing(); videoActions(); save();
        }
      }
      if (!fromHash() && d.location && ORDER.indexOf(d.location) >= 0 && d.location !== S.last) show(d.location, false);
    });

    window.FDCourse = { state: function () { return S; }, show: show, reset: function () { S = { done: {}, sc: [null, null, null], attempt: 1 }; save(); } };
    show(fromHash() || S.last || 'check', !!fromHash() && 'top');
    if (inFrame) report('start');
  })();

  /* ---------- staying current: the stepper ---------- */
  var stepper = byId('stepper');
  if (stepper) (function () {
    var steps = all('.step', stepper), links = all('.slist a');
    var ids = steps.map(function (s) { return s.id; });
    function show(id, focus) {
      if (ids.indexOf(id) < 0) id = 's1';
      steps.forEach(function (s) { s.hidden = s.id !== id; });
      links.forEach(function (a) { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
      if (focus) {
        var top = stepper.getBoundingClientRect().top + window.scrollY - 16;
        if (window.scrollY > top || focus === 'top') window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
        var h = byId('h-' + id); if (h) h.focus({ preventScroll: true });
      }
    }
    function fromHash() { var h = (location.hash || '').slice(1); return ids.indexOf(h) >= 0 ? h : null; }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a) return;
      var h = a.getAttribute('href').slice(1);
      if (ids.indexOf(h) >= 0) { e.preventDefault(); if (location.hash !== '#' + h) history.pushState(null, '', '#' + h); show(h, 'top'); }
      else if (h === 'instructions') { var hi = byId('h-instr'); if (hi) setTimeout(function () { hi.focus({ preventScroll: true }); }, 0); }
    });
    window.addEventListener('popstate', function () { show(fromHash() || 's1', true); });
    window.addEventListener('hashchange', function () { var h = fromHash(); if (h) show(h, true); });
    show(fromHash() || 's1', fromHash() ? 'top' : false);
    window.FDStepper = { show: show };
  })();

  /* before and after slider */
  all('.cmp').forEach(function (c) {
    var r = c.querySelector('input[type=range]'), layer = c.querySelector('.after-layer'), div = c.querySelector('.divider');
    if (!r) return;
    function draw() { var v = +r.value; layer.style.clipPath = 'inset(0 0 0 ' + v + '%)'; div.style.left = v + '%'; r.setAttribute('aria-valuetext', v <= 2 ? 'All 12.4' : v >= 98 ? 'All 12.3' : Math.round(v) + '% showing 12.3, the rest 12.4'); }
    r.addEventListener('input', draw); draw();
  });

  /* ---------- help article: was this helpful? ---------- */
  var hp = byId('helpful');
  if (hp) (function () {
    var KEY = 'fdHelpful', v = store(KEY);
    var btns = all('button[data-v]', hp);
    function draw() {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false'); });
      byId('hmsg').textContent = v === 'yes' ? 'Thanks for letting us know.' : v === 'no' ? 'Thanks. In a real help centre, this would ask what was missing and go to the documentation team.' : '';
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { v = b.getAttribute('data-v'); store(KEY, v); draw(); }); });
    draw();
  })();
})();
