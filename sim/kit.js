/* Shared pieces for the practice modes: URL flags, the fit-to-frame stage (and the real phone layout under 760 px), stage
   coordinates, the one-at-a-time voice, narrated portraits with their fallbacks, overlays with focus handling, the desk tray,
   the docked guide sheet on phones, postMessage to the parent page, full screen, and the QA helpers (?qa=1). */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  const m0 = q.get('mode');
  const MODE = ['try', 'do', 'new', 'cap'].includes(m0) ? m0 : 'try';
  const MUTE = q.get('mute') === '1', FAST = q.get('fast') === '1', QAON = q.get('qa') === '1';
  const SPEED = FAST ? 8 : 1, EMBED = window.parent !== window;
  const VO = window.VO || {}, ART = window.ART || {}, VID = window.VID || {}, LN = window.LINES || {}, UI = LN.UI || {};
  const W = 1350, MINH = 600, MAXH = 820;
  const $ = (s, r) => (r || document).querySelector(s);
  const stage = $('#stage'), hud = $('#hud');
  const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const PH = window.matchMedia ? window.matchMedia('(max-width: 759px)') : { matches: false, addEventListener() {} };
  if (window.App) window.App.cfg.speed = SPEED;
  function el(cls, html, tag) { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const IC = {
    on: svg('M3 9v6h4l5 4V5L7 9H3zm13.500 3a4.500 4.500 0 0 0-2.500-4v8a4.500 4.500 0 0 0 2.500-4zM14 3.200v2.100a7 7 0 0 1 0 13.400v2.100a9 9 0 0 0 0-17.600z'),
    off: svg('M3 9v6h4l5 4V5L7 9H3zm13.600-.700-1.400 1.400 2.300 2.300-2.300 2.300 1.400 1.400 2.300-2.300 2.300 2.300 1.400-1.400-2.300-2.300 2.300-2.300-1.400-1.400-2.300 2.300z'),
    replay: svg('M12 5V1.500L7 6l5 4.500V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z'),
    left: svg('M10 5l1.400 1.400L6.800 11H21v2H6.800l4.600 4.600L10 19l-7-7z'),
    down: svg('M19 10l-1.400-1.400L13 13.200V3h-2v10.200L6.400 8.600 5 10l7 7z'),
    up: svg('M7.400 15.400 12 10.800l4.600 4.600L18 14l-6-6-6 6z'),
    chevd: svg('M7.400 8.600 12 13.200l4.600-4.600L18 10l-6 6-6-6z'),
    zoom: svg('M15.500 14h-.800l-.300-.300A6.500 6.500 0 1 0 14 15.500l.300.300v.800l5 5 1.500-1.500zm-6 0a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9zm.500-7H9v2H7v1h2v2h1v-2h2V9h-2z'),
    close: svg('M19 6.400 17.600 5 12 10.600 6.400 5 5 6.400 10.600 12 5 17.600 6.400 19 12 13.400 17.600 19 19 17.600 13.400 12z')
  };
  const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
  const textSecs = (s) => Math.max(3, words(s) * 0.38);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- the stage: 1350 wide, as tall as the frame allows (600 to 820), scaled to fit. Under 760 px wide, or whenever
     the scale would drop under 0.94 (a tablet, a small laptop window, a short frame), the reflowed one-column layout at real
     size instead, capped at 760 px and centred. ---------- */
  let stageH = 760, phoneNow = null;
  const MINK = 0.94;
  const narrow = () => MODE !== 'cap' && (!!PH.matches || Math.min(innerWidth / W, innerHeight / MINH) < MINK);
  const isPhone = () => (phoneNow == null ? narrow() : phoneNow);
  function fit() {
    const was = phoneNow; phoneNow = narrow();
    document.documentElement.classList.toggle('phone', phoneNow);
    if (was != null && was !== phoneNow) setTimeout(dockSync, 0);
    if (isPhone()) { stage.style.width = ''; stage.style.height = ''; stage.style.transform = ''; stage.classList.remove('short'); stageH = stage.clientHeight; return; }
    const f = $('#fit'), vw = f.clientWidth, vh = f.clientHeight;
    const k = Math.min(vw / W, vh / MINH), H = Math.max(MINH, Math.min(MAXH, vh / k));
    stageH = Math.round(H);
    stage.style.width = W + 'px'; stage.style.height = stageH + 'px'; stage.style.transform = `scale(${k}) translate(-50%, -50%)`;
    stage.classList.toggle('short', stageH < 700);
  }
  if (PH.addEventListener) PH.addEventListener('change', () => { fit(); dockSync(); });
  const scale = () => (isPhone() ? 1 : stage.getBoundingClientRect().width / W);
  function rectOf(e) { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale(); return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; }

  /* ---------- voice: one clip at a time; the text is always on screen; clips play only if listed in audio/manifest.js.
     say() returns a promise that settles when the clip ends, is cut off, or (with o.wait and no clip) after the reading time of o.text,
     which is the larger of 3 s and 0.38 s a word. ---------- */
  const Voice = (() => {
    let on = true; try { on = localStorage.getItem('fdSound') !== 'off'; } catch (e) { /* private mode */ }
    let cur = null, curDone = null, last = '', lastText = '', blocked = false;
    /* a line with no playable file is held on screen for its reading time; stop() ends the wait early */
    function reading(r, text) { const stopT = () => { clearTimeout(t); r(); }; const t = setTimeout(() => { if (curDone === stopT) curDone = null; r(); }, QAON && FAST && MUTE ? 350 : textSecs(text) * 1000 / SPEED); curDone = stopT; }
    const fading = new Set();
    const played = {}, warm = {}, subs = [];
    const has = (id) => !!(id && VO[id]) && !MUTE && !FAST;
    function settle() { const d = curDone; curDone = null; if (d) d(); }
    function stop() {
      const a = cur; cur = null; settle(); if (!a) return;
      if (a.tagName === 'VIDEO') { try { a.pause(); } catch (e) { /* gone */ } return; }
      fading.add(a);
      let v = a.volume; const t = setInterval(() => { v -= 0.25; if (v <= 0) { clearInterval(t); a.pause(); fading.delete(a); } else a.volume = v; }, 25);
    }
    function setBlocked(v) { if (blocked === v) return; blocked = v; subs.forEach((f) => f(v)); }
    function play(a) { const p = a.play(); if (p && p.then) p.then(() => setBlocked(false), (err) => { if (err && err.name === 'NotAllowedError') setBlocked(true); if (a.__fail) a.__fail(); else if (a === cur) { cur = null; settle(); } }); return p; }
    function say(id, o) {
      o = o || {};
      if (!id || id === 'wrong' || id === 'fixit') return Promise.resolve();
      last = id; lastText = o.text || '';
      if (o.once && played[id]) { stop(); return Promise.resolve(); }
      if (cueWait() > 0 && on && has(id)) {
        stop();
        return new Promise(resolve => {
          const t = setTimeout(() => { curDone = null; say(id,o).then(resolve); }, cueWait());
          curDone = () => { clearTimeout(t); resolve(); };
        });
      }
      played[id] = 1; stop();
      const fallback = () => (o.wait ? new Promise((r) => reading(r, o.text)) : Promise.resolve());
      if (!on || !has(id)) return fallback();               // a line with no clip is never sent to the player
      const a = warm[id] || new Audio('audio/' + id + '.mp3'); delete warm[id]; a.currentTime = 0; a.volume = 1; cur = a;
      const done = new Promise((r) => {
        curDone = r; const fin = () => { if (cur === a) { cur = null; settle(); } };
        /* a file that fails or is blocked: the text stays up for its reading time, and the lesson carries on */
        a.__fail = () => { if (cur !== a) return; cur = null; if (o.wait) reading(r, o.text); else { curDone = null; r(); } };
        a.addEventListener('ended', fin, { once: true }); a.addEventListener('error', a.__fail, { once: true });
      });
      play(a);
      return done;
    }
    /* a narrated portrait: the video carries its own audio; muted when the voice is off */
    function video(v, secs) {
      if (on && cueWait() > 0) {
        stop();
        return new Promise(resolve => {
          const t = setTimeout(() => { curDone = null; video(v,secs).then(resolve); }, cueWait());
          curDone = () => { clearTimeout(t); resolve(); };
        });
      }
      stop(); cur = v;
      return new Promise((r) => {
        curDone = r;
        const fin = () => { if (cur === v) { cur = null; settle(); } };
        const fail = () => { if (cur !== v) return; cur = null; curDone = null; try { v.pause(); } catch (e) { /* gone */ } r('fail'); };   // the caller falls back to the still
        v.addEventListener('ended', fin, { once: true }); v.addEventListener('error', fail, { once: true });
        v.muted = !on;
        const p = v.play();
        if (p && p.then) p.then(() => setBlocked(false), (err) => { if (err && err.name === 'NotAllowedError') { setBlocked(true); v.muted = true; v.play().catch(fail); } else fail(); });
        setTimeout(() => { if (cur === v) { try { v.pause(); } catch (e) { /* gone */ } fin(); } }, ((secs || 10) + 4) * 1000);   // never wait forever on a clip that stalls
      });
    }
    return {
      say, stop, has, video,
      get speaking() { return !!cur || fading.size > 0; },
      get on() { return on; }, get last() { return last; }, get blocked() { return blocked; }, get busy() { return !!(cur || curDone); },
      /* resolves once nothing is speaking (a clip, a voice line, or a line held for its reading time) */
      idle() { return new Promise((r) => { const t = setInterval(() => { if (!cur && !curDone) { clearInterval(t); r(); } }, 150); }); },
      dur: (id, text) => (on && has(id) ? VO[id] : textSecs(text)),
      onBlocked(fn) { subs.push(fn); },
      warm(id) { if (has(id) && on && !warm[id]) { const a = new Audio(); a.preload = 'auto'; a.src = 'audio/' + id + '.mp3'; warm[id] = a; } },
      replay() { if (last) { played[last] = 0; say(last, { text: lastText }); } },
      unblock() { setBlocked(false); if (!on) this.set(true); this.replay(); },
      set(v) { on = v; try { localStorage.setItem('fdSound', v ? 'on' : 'off'); } catch (e) { /* private mode */ } if (!v) { stop(); stopCues(); } },
      play
    };
  })();

  let speechAt = 0, pendingCue = 0, cue = null, advance = null, lastControl = null;
  const ear = el('sr');
  ear.id = 'stampLive';
  ear.setAttribute('role','status');
  ear.setAttribute('aria-live','polite');
  ear.setAttribute('aria-atomic','true');
  if (MODE !== 'cap') document.body.append(ear);

  function stopCues() {
    clearTimeout(pendingCue);
    if (!cue) return;
    const a = cue; cue = null;
    speechAt = 0;
    if (!a.ended && !a.paused) {
      speechAt = performance.now() + (a.dataset.sound === 'tick' ? 55 : 330);
      const fade = setInterval(() => {
        if (a.volume <= .25) { clearInterval(fade); a.pause(); }
        else a.volume -= .25;
      }, 8);
    }
  }
  function sound(name) {
    if (!Voice.on || FAST || MUTE) return;
    stopCues();
    const a = cue = new Audio('sfx/' + name + '.wav');
    a.dataset.sound = name;
    const gap = name === 'tick' ? 20 : 300;
    // Wait for the real end event. A stalled effect must never block the lesson.
    speechAt = performance.now() + 3000;
    a.onended = () => {
      if (cue === a) { cue = null; speechAt = performance.now() + gap; }
    };
    a.play().catch(() => {
      if (cue === a) { cue = null; speechAt = 0; }
    });
  }
  function cueWait() {
    if (cue && performance.now() >= speechAt) stopCues();
    const left = Math.ceil(speechAt - performance.now());
    return cue ? Math.min(40, left) : left;
  }
  function remember(e) {
    const b = e.target.closest('#win [data-t], #trayLook, [data-opt], [data-dec], #lookC');
    lastControl = b && (b.closest('label.rad, label.chk') || b);
  }
  ['pointerdown','input','change','click'].forEach(type=>document.addEventListener(type,remember,true));
  function correct() {
    ringOff();
    const node = lastControl; lastControl = null;
    if (node && node.isConnected && node.offsetWidth && !node.closest('[inert]')) {
      const mark = el('success-ring','<i>✓</i>');
      mark.setAttribute('aria-hidden','true');
      const follow = () => {
        const b = node.getBoundingClientRect();
        const top = document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        if (!node.isConnected || !node.offsetWidth || !node.contains(top)) { mark.remove(); return; }
        const r = rectOf(node);
        Object.assign(mark.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
        if (mark.isConnected) requestAnimationFrame(follow);
      };
      stage.append(mark); follow();
      setTimeout(()=>mark.remove(), FAST ? 45 : 300);
    }
    if (!Voice.speaking && !Voice.busy) sound('tick');
  }

  async function finishSpeech() {
    // A second action can move on early. Wait for any outgoing audio fade as well.
    const stop = e => { if (e.key !== 'Escape') Voice.stop(); };
    document.addEventListener('pointerdown',stop,true);
    document.addEventListener('keydown',stop,true);
    try {
      while (Voice.speaking || Voice.busy) await new Promise(r=>setTimeout(r,20));
    } finally {
      document.removeEventListener('pointerdown',stop,true);
      document.removeEventListener('keydown',stop,true);
    }
  }
  function interrupt(e) {
    if (e.key === 'Escape') return;
    if (advance) { stopCues(); advance(); }
  }
  document.addEventListener('pointerdown', interrupt, true);
  document.addEventListener('keydown', interrupt, true);
  document.addEventListener('click', interrupt, true);
  function hold(duration, onEnd) {
    return new Promise(resolve => {
      const timer = setTimeout(complete,FAST ? 45 : duration);
      function complete() {
        if (advance !== complete) return;
        clearTimeout(timer); advance = null; onEnd(); resolve();
      }
      advance = complete;
    });
  }
  async function part(index, name, done, off=false, movedOn=false) {
    if (Voice.speaking || Voice.busy) await finishSpeech();
    const neutral = off || movedOn;
    const label = neutral ? 'Moving on' : MODE === 'do' && index < 4 ? `Arrival ${index+1} handled` : name;
    const detail = off ? name + ' · the ledger is still off' : movedOn || (MODE === 'do' && index < 4) ? name : 'Done';
    const stamp = el(neutral ? 'stamp off' : 'stamp',`<i>${neutral ? '!' : '✓'}</i><div><strong>${esc(label)}</strong><span>${esc(detail)}</span></div>`);
    stamp.setAttribute('aria-hidden','true');
    const guide = $('#guide');
    function place() {
      const g = rectOf(guide);
      stamp.style.width = Math.min(310, g.w-16)+'px';
      stamp.style.left = (g.x+g.w/2)+'px';
      const head = guide.querySelector('.ghead');
      stamp.style.top = (head.offsetHeight ? rectOf(head).y+head.offsetHeight+4 : g.y+2)+'px';
      guide.style.setProperty('--stamp-height',(stamp.offsetHeight+4)+'px');
    }
    guide.classList.remove('incoming');
    guide.classList.add('stamping');
    const outgoing = guide.querySelector('.gbody');
    if (outgoing.contains(document.activeElement)) {
      guide.tabIndex = -1;
      guide.focus({preventScroll:true});
    }
    outgoing.inert = true;
    stage.append(stamp); place();
    window.addEventListener('resize',place);
    ear.textContent = label + '. ' + detail + '.';
    setPhase(index+1);
    const segment = $('.phase-line').children[index];
    segment.classList.add('sweep');
    if (neutral) stopCues();
    else if (cue && cue.dataset.sound === 'tick' && !cue.ended && !cue.paused)
      pendingCue = setTimeout(()=>sound('part'),145);
    else sound('part');
    return hold(1200,()=>{
      stamp.remove(); segment.classList.remove('sweep');
      guide.style.removeProperty('--stamp-height');
      outgoing.inert = false;
      guide.classList.remove('stamping');
      guide.classList.add('incoming');
      window.removeEventListener('resize',place);
      if (done) done();
    });
  }
  async function complete(passed, done) {
    if (Voice.speaking || Voice.busy) await finishSpeech();
    setPhase(5);
    if (!passed) { stopCues(); done(); return; }
    sound('finish');
    return hold(1320,done);
  }
  function count(el, value) {
    cancelAnimationFrame(el.frame);
    const initial = Number(el.textContent) || 0;
    if (RM.matches || FAST || initial === value) { el.textContent = value; return; }
    const t = performance.now();
    function update(now) {
      const f = Math.min(1,Math.max(0,(now-t)/600));
      el.textContent = Math.round(initial + (value-initial)*(1-(1-f)**3));
      if (f<1) el.frame = requestAnimationFrame(update);
    }
    el.frame = requestAnimationFrame(update);
  }

  /* ---------- pictures: a photograph when img/manifest.js lists it, otherwise an intentional placeholder ---------- */
  function portrait(id, name, cls) {
    const ini = name.split(' ').map((w) => w[0]).join('').slice(0, 2);
    return ART[id] ? `<img class="av ${cls || ''}" src="img/${id}.jpg" alt="">` : `<span class="av ph ${cls || ''}" aria-hidden="true">${ini}</span>`;
  }
  function photo(id, o) {
    o = o || {};
    if (id && ART[id]) return `<img class="pic${o.cls ? ' ' + o.cls : ''}" src="img/${id}.jpg" alt="${esc(o.alt || '')}"${o.pos != null ? ` style="object-position:50% ${o.pos}%"` : ''}>`;
    return `<span class="phf${o.cls ? ' ' + o.cls : ''}" aria-hidden="true"><b>${esc(o.ini || '')}</b>${o.cap ? `<i>${esc(o.cap)}</i>` : ''}</span>`;
  }
  /* a narrated portrait in host: the clip when vid/manifest.js lists it (sound on or off, muted when off), else the still with the
     voice clip, else the still with the caption held for its reading time. Resolves when the line is over. */
  function clip(host, clipId, o) {
    o = o || {};
    const L = (LN.LIPSYNC || {})[clipId] || {}, line = o.line || L.line, still = o.still || L.still;
    const text = o.text != null ? o.text : ((LN[L.sec] || {})[line] || '');
    if (clipId && VID[clipId] && !MUTE && !FAST) {
      host.innerHTML = `<video class="pic lip${o.cls ? ' ' + o.cls : ''}" playsinline preload="auto" aria-hidden="true"${ART[still] ? ` poster="img/${still}.jpg"` : ''} src="vid/${clipId}.mp4"></video>`;
      /* a clip that fails to load or play: the still, with the voice line (or the caption for its reading time) */
      return Voice.video(host.querySelector('video'), VID[clipId]).then((r) => { if (r !== 'fail') return r;
        host.innerHTML = photo(still, { alt: o.alt, ini: o.ini, cls: o.cls, pos: o.pos }); return Voice.say(line, { wait: true, text }); });
    }
    host.innerHTML = photo(still, { alt: o.alt, ini: o.ini, cls: o.cls, pos: o.pos });
    return Voice.say(line, { wait: true, text });
  }

  /* ---------- overlays on the stage: focus moves in, Tab stays in, focus goes back on close ---------- */
  const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';
  function trap(box, onEsc, active) {
    box.addEventListener('keydown', (e) => {
      if (active && !active()) return;
      if (e.key === 'Escape') { if (onEsc) { e.preventDefault(); e.stopPropagation(); onEsc(); } return; }
      if (e.key !== 'Tab') return;
      const f = Array.from(box.querySelectorAll(FOCUSABLE)).filter((x) => x.offsetParent !== null && x.tabIndex >= 0 && !x.closest('[inert]') && getComputedStyle(x).visibility === 'visible');
      if (!f.length) { e.preventDefault(); return; }
      const a = document.activeElement;
      if (!box.contains(a)) { e.preventDefault(); f[0].focus(); return; }
      if (EMBED && !active && !box.matches('.mc,.look')) return;
      if (!f.includes(a)) {
        e.preventDefault();
        const list = e.shiftKey ? f.reverse() : f;
        const side = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
        (list.find(b => a.compareDocumentPosition(b) & side) || list[0]).focus();
        return;
      }
      if (e.shiftKey && (a === f[0] || a.matches('h2[tabindex="-1"], h3[tabindex="-1"]'))) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }
  function overlay(html, o) {
    o = o || {};
    const back = o.back || document.activeElement;
    const ov = el('ov' + (o.cls ? ' ' + o.cls : ''), `<div class="box" role="dialog" aria-modal="true"${o.label ? ` aria-label="${esc(o.label)}"` : ' aria-labelledby="ovT"'}>${html}</div>`);
    const others = Array.from(stage.children).filter((c) => !c.hasAttribute('inert'));
    others.forEach((c) => { c.setAttribute('inert', ''); });
    stage.appendChild(ov);
    trap(ov, o.esc ? () => ov.close() : null); sblockIn(ov.querySelector('.box'));
    const first = ov.querySelector(o.focus || FOCUSABLE); if (first) first.focus({ preventScroll: true });
    ov.close = (restore) => { ov.remove(); others.forEach((c) => { c.removeAttribute('inert'); }); if (o.onClose) o.onClose(); if (restore !== false && back && back.focus && document.contains(back) && !back.closest('[inert]')) back.focus({ preventScroll: true }); };
    return ov;
  }
  /* the parent page (course.html, the SCORM wrapper) listens for src 'deposit-sim' */
  /* served over http(s), messages go only to a parent on the same origin; opened from a file, there is no origin to name */
  const TARGET = /^https?:$/.test(location.protocol) ? location.origin : '*';
  const post = (data) => { try { if (EMBED) window.parent.postMessage(data, TARGET); } catch (e) { /* opened on its own */ } };
  const report = (data) => post(Object.assign({ src: 'deposit-sim', app: 'practice-back-office', mode: MODE }, data));
  const toCourse = (advance=false) => { Voice.stop(); stopCues(); post({ fdCourse: true, type: 'close', src: 'deposit-sim', mode: MODE, advance, keyboard: stage.classList.contains('by-key') }); };
  const backBtn = (passed=true) => EMBED ? `<button class="go alt" type="button" id="ovBack" data-advance="${passed}">${passed ? 'Continue the course' : esc(UI.backCourse)}</button>` : '';
  function wireBack(root) {
    const b = root.querySelector('#ovBack');
    if (b) b.onclick = () => toCourse(b.dataset.advance === 'true');
  }
  async function greeting(ov, id, text) {
    const b = ov.querySelector('#ovStart'), line = ov.querySelector('.say');
    if (Voice.on && Voice.has(id)) {
      b.className = 'lnk'; b.id = 'ovSkip'; b.textContent = LN.DO.skip;
      b.onclick = () => Voice.stop();
      line.classList.add('speaking');
      await Voice.say(id,{text});
      if (Voice.speaking) await finishSpeech();
    }
    ov.close(false);
  }
  function isolate(active) {
    $('#win').inert = $('#tray').inert = active;
    const guide = $('#guide');
    if (active) {
      guide.dataset.keep = '1';
      setDock(true);
      if (!$('#askTint')) {
        const tint = el('ask-tint'); tint.id='askTint'; tint.setAttribute('aria-hidden','true');
        tint.onclick = () => guide.querySelector('[data-opt],#gCont,#dDone')?.focus();
        stage.append(tint);
      }
    } else {
      delete guide.dataset.keep; $('#askTint')?.remove();
    }
  }
  const canFs = !!(document.documentElement.requestFullscreen && document.fullscreenEnabled !== false);
  const goFs = () => { try { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed */ } };
  const toggleFs = () => { if (document.fullscreenElement) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } else goFs(); };

  function bar(title) {
    const b = $('#bar');
    b.hidden = EMBED;
    stage.classList.toggle('embedded', EMBED);
    b.innerHTML = `<h1>${esc(title)}</h1>${canFs && !EMBED ? `<button class="bb" type="button" id="bFull">${esc(UI.full)}</button>` : ''}`;
    const f = $('#bFull');
    if (f) {
      f.onclick = toggleFs;
      document.addEventListener('fullscreenchange', () => { f.textContent = document.fullscreenElement ? UI.exitFull : UI.full; });
    }
    b.after(el('phase-line', '<i></i>'.repeat(5)));
    document.documentElement.classList.add('practice');
    // Search has already redrawn the rows on input. Avoid replacing a pressed row on blur.
    $('#win').addEventListener('change', e => {
      if (e.target.id === 'dSearch' && e.target.value === window.App.st.q) e.stopPropagation();
    }, true);
    if (FAST) stage.classList.add('fast');
  }
  function setPhase(n, upto) {
    const track = $('.phase-line');
    const step = Math.min(n+1,5);
    track.setAttribute('role','progressbar');
    track.setAttribute('aria-valuemax','5');
    track.setAttribute('aria-valuenow',String(step));
    track.setAttribute('aria-label', MODE === 'do' ? (step === 5 ? LN.DO.bankRun : LN.DO.arrivalOf.replace('{n}',step)) : LN.TRY.partOf.replace('{n}',step).replace('{t}',5));
    document.querySelectorAll('.phase-line i').forEach((x, i) => {
      const state = i < Math.max(n, upto || 0) ? 'done' : i === n ? 'now' : '';
      if (x.className !== state) x.className = state;
    });
  }
  function more(labels, jump) {
    const b = el('c-ic', '•••', 'button');
    if (EMBED && q.get('keyboard') === '1') stage.classList.add('by-key');
    document.addEventListener('pointerdown', () => stage.classList.remove('by-key'), true);
    document.addEventListener('keydown', () => stage.classList.add('by-key'), true);
    b.id = 'gMore'; b.type = 'button'; b.setAttribute('aria-label', 'More');
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'gMenu');
    const menu = el('g-menu', `<button type="button" id="bRestart">${esc(UI.restart)}</button>
      <select id="gJump" aria-label="Jump to a step…"><option value="">Jump to a step…</option>${labels.map((name,i) => `<option value="${i}">${esc(name)}</option>`).join('')}</select>`);
    menu.id = 'gMenu'; menu.hidden = true;
    const head = $('.ghead');
    head.append(b, menu);
    // Keep the speaker beside Carmen whenever there is room for it.
    function fitTools() {
      const replay = $('#gRep'), sound = $('#gSnd');
      const tight = !EMBED || isPhone();
      const busyDesk = !$('#tray').hidden && document.querySelectorAll('#dNext button').length > 1;
      const voiceMenu = MODE === 'do' && tight && busyDesk;
      const replayMenu = tight || MODE === 'do';
      if (sound.parentNode !== (voiceMenu ? menu : head)) {
        if (voiceMenu) menu.insertBefore(sound,replay.parentNode===menu ? replay : null);
        else head.insertBefore(sound,b);
      }
      if (replay.parentNode !== (replayMenu ? menu : head)) {
        if (replayMenu) menu.append(replay); else head.insertBefore(replay,b);
      }
    }
    fitTools();
    if (MODE === 'do') {
      const changes = new MutationObserver(fitTools);
      changes.observe($('#dNext'), { childList:true });
      changes.observe($('#tray'), { attributes:true, attributeFilter:['hidden'] });
    }
    window.addEventListener('resize', fitTools);
    const toggle = (show, focus) => {
      menu.hidden = !show;
      stage.classList.toggle('more-open',show);
      b.setAttribute('aria-expanded', String(show));
      if (focus) (show ? $('#bRestart') : b).focus();
    };
    b.onclick = () => toggle(menu.hidden, true);
    $('#bRestart').onclick = () => { Voice.stop(); location.reload(); };
    $('#gJump').onchange = (e) => {
      const value = e.target.value; if (!value) return;
      e.target.value = ''; toggle(false, true); jump(+value);
    };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); e.stopPropagation(); toggle(false, true); }
    }, true);
    for (const ev of ['focusin', 'pointerdown']) document.addEventListener(ev, e => {
      if (!menu.hidden && !menu.contains(e.target) && !b.contains(e.target)) toggle(false);
    });
  }

  /* ---------- the desk tray: what just arrived, as real text, with Look closer ---------- */
  const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function w100(n) { if (n < 20) return NUMW[n]; const t = Math.floor(n / 10), u = n % 10; return TENS[t] + (u ? '-' + NUMW[u] : ''); }
  function w1000(n) { const h = Math.floor(n / 100), r = n % 100; return (h ? NUMW[h] + ' hundred' + (r ? ' ' : '') : '') + (r || !h ? w100(r) : ''); }
  function amountWords(n) { const th = Math.floor(n / 1000), r = Math.round(n % 1000); let s = (th ? w1000(th) + ' thousand' : '') + (r ? (th ? ' ' : '') + w1000(r) : ''); s = s || 'zero'; return s.charAt(0).toUpperCase() + s.slice(1) + ' and 00/100'; }
  const SIG = '<svg class="sigsvg" viewBox="0 0 220 60" aria-hidden="true" focusable="false"><path d="M6 44c10-2 16-26 24-30 6-3 3 22 9 22 5 0 9-18 14-18 4 0 1 14 6 14 6 0 9-10 14-10 3 0 2 8 6 8 5 0 10-16 16-16 4 0 0 18 6 18 7 0 12-12 18-12 4 0 2 9 7 9 6 0 14-6 22-8m-128 4c22-3 60-4 96-8" fill="none" stroke="#1E2F6B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const DOC = {
    cheque(o) {
      return `<div class="doc chq"><div class="c1"><div class="payer"><b>${esc(o.payer)}</b><span>Practice Bank · Branch 00417</span></div><p class="cno">No. <b>${esc(o.no)}</b></p></div>
        <p class="c2"><span class="lbl">Date</span><span class="dv">${esc(o.date)}</span></p>
        <p class="c3"><span class="lbl">Pay to the order of</span><span class="payee">${esc(o.payee)}</span><span class="amtbox">${esc(o.amount)}</span></p>
        <p class="c4"><span class="words">${esc(o.words)}</span><span class="lbl">dollars</span></p>
        <div class="c5"><p class="memo"><span class="lbl">Memo</span> ${esc(o.memo)}</p><p class="sig">${SIG}<span class="sr">Signed by ${esc(o.signer)}</span></p></div>
        <p class="micr" aria-hidden="true">${esc(o.no)}  00417  004  7731906</p></div>`;
    },
    wire(o) {
      return `<div class="doc wire"><p class="wh"><b>Practice Bank</b><span>Incoming wire</span></p><dl>
        <div><dt>Amount</dt><dd class="big">${esc(o.amount)}</dd></div><div><dt>From</dt><dd>${esc(o.from)}</dd></div><div><dt>Reference</dt><dd>${esc(o.ref)}</dd></div>
        <div><dt>To</dt><dd>${esc(o.to)}</dd></div><div><dt>Arrived</dt><dd>${esc(o.when)}</dd></div></dl></div>`;
    },
    email(o) {
      return `<div class="doc mail"><dl class="mh"><div><dt>From</dt><dd>${esc(o.from)}</dd></div><div><dt>To</dt><dd>${esc(o.to)}</dd></div><div><dt>Sent</dt><dd>${esc(o.when)}</dd></div><div><dt>Subject</dt><dd><b>${esc(o.subject)}</b></dd></div></dl>
        <div class="mb"><p class="rc"><b>${esc(o.subject)}</b></p><p>${esc(o.body)}</p><p class="fine">${esc(o.sign)}</p></div></div>`;
    }
  };
  const tray = (() => {
    let item = null, onLook = null, looks = 0;
    const host = $('#tray');
    function draw() {
      if (!host) return;
      host.hidden = !item;
      if (!item) { host.replaceChildren(); return; }
      host.innerHTML = `<p class="tlab">${esc(UI.onDesk)}</p><div class="tmini ${item.kind}" aria-hidden="true"><div class="tmi">${DOC[item.kind](item)}</div></div>
        <p class="tcap"><b>${esc(item.title)}</b><span>${esc(item.sub)}</span></p><button class="tlook" type="button" id="trayLook">${IC.zoom}${esc(UI.lookCloser)}<span class="sr">: ${esc(item.title)}</span></button>`;
      host.querySelector('#trayLook').onclick = look;
      /* the thumbnail is a picture of the document, not something to read: its words become grey bars, so nothing renders as tiny text */
      const tw = document.createTreeWalker(host.querySelector('.tmi'), NodeFilter.SHOW_TEXT), tn = [];
      while (tw.nextNode()) if (tw.currentNode.nodeValue.trim()) tn.push(tw.currentNode);
      tn.forEach((t) => { const b = document.createElement('i'); b.className = 'tbar'; b.style.width = Math.max(1, t.nodeValue.trim().length * 0.52).toFixed(1) + 'em'; t.replaceWith(b); });
    }
    function look() {
      if (!item) return;
      looks++;
      const ov = overlay(`<div class="lookh"><h2 id="ovT">${esc(item.title)}</h2></div>
        <div class="lookdoc" tabindex="0" role="region" aria-label="${esc(item.title)}">${DOC[item.kind](item)}</div><div class="btns"><button class="go" type="button" id="lookC">${esc(UI.close)}</button></div>`, { cls: 'look', esc: true, focus: '#lookC', onClose: () => { if (onLook) onLook('closed'); } });
      ov.querySelector('#lookC').onclick = () => ov.close();
      if (onLook) onLook('open');
    }
    return { set(x) { item = x; draw(); }, get item() { return item; }, look, onLook(fn) { onLook = fn; }, get looks() { return looks; } };
  })();
  /* the things that land on the desk in this story, as tray items */
  const ITEMS = {
    chq482: { kind: 'cheque', title: 'Cheque 000482', sub: 'From Tom and Aisha Greene', no: '000482', payer: 'Tom Greene · Aisha Greene', date: '2026-12-11', payee: 'Harbourline Realty in trust', amount: '$20,000.00', words: amountWords(20000), memo: 'Deposit, 48 Birchmount Lane', signer: 'Aisha Greene' },
    chq117: { kind: 'cheque', title: 'Cheque 000117', sub: 'From Owen and Grace Tully', no: '000117', payer: 'Owen Tully · Grace Tully', date: '2026-12-14', payee: 'Marcus Bell', amount: '$12,000.00', words: amountWords(12000), memo: 'Deposit, 310 Quarry Road', signer: 'Grace Tully' },
    chq118: { kind: 'cheque', title: 'Cheque 000118', sub: 'From Owen and Grace Tully', no: '000118', payer: 'Owen Tully · Grace Tully', date: '2026-12-14', payee: 'Harbourline Realty in trust', amount: '$12,000.00', words: amountWords(12000), memo: 'Deposit, 310 Quarry Road', signer: 'Grace Tully' },
    wire231: { kind: 'wire', title: 'Incoming wire · $15,000.00', sub: 'From Priya Nair', amount: '$15,000.00', from: 'Priya Nair', ref: 'W-88231', to: 'Harbourline Realty trust account', when: 'Mon Dec 14, 2026, 9:05 AM' },
    sr5530: { kind: 'email', title: 'Email: Receipt SR-5530', sub: 'From Stonebridge Realty', from: 'Stonebridge Realty, accounts', to: 'You, Harbourline Realty', when: 'Mon Dec 14, 2026, 11:40 AM', subject: 'Receipt SR-5530',
      body: 'We confirm receipt of $30,000.00 from Samuel Brandt on Friday, December 11, held in the Stonebridge Realty trust account for 77 Larch Street.', sign: 'Stonebridge Realty, trust accounting' },
    ct2291: { kind: 'email', title: 'Email: Receipt CT-2291', sub: 'From Clearwater Title', from: 'Clearwater Title, trust desk', to: 'You, Harbourline Realty', when: 'Thu Dec 10, 2026, 11:20 AM', subject: 'Receipt CT-2291',
      body: 'We confirm receipt of $18,000.00 by wire from Irene Castillo on Thursday, December 10, held in the Clearwater Title trust account for 5 Fenwick Close.', sign: 'Clearwater Title, trust desk' }
  };

  /* ---------- the guide card on a phone: two lines above the software, expands on tap ---------- */
  let dockCard = null, dockOpen = false, dockPeek = null, dockTog = null;
  function dock(card, peekHtml) {
    dockCard = card;
    trap(card,null,()=>!!card.dataset.keep);
    dockTog = el('gtog', `<span class="gpeek"></span><span class="gsay">${esc(UI.stepClose)}</span><span class="sr gopen">${esc(UI.stepOpen)}</span><span class="gchev">${IC.up}</span>`, 'button');
    dockTog.type = 'button'; dockTog.id = 'gTog'; dockTog.setAttribute('aria-expanded', 'false');
    card.insertBefore(dockTog, card.firstChild);

    dockPeek = dockTog.querySelector('.gpeek');
    dockTog.onclick = () => setDock(!dockOpen);
    if (peekHtml) dockPeek.innerHTML = peekHtml;
    for (const region of [$('#tray'), $('#win')]) {
      region.addEventListener('focusin', () => {
        if (dockOpen && !dockCard.dataset.keep) setDock(false);
      });
    }
    if (window.ResizeObserver) new ResizeObserver(dockSync).observe(card);
    dockSync();
  }
  function setDock(open) {
    if (!dockCard) return;
    const a = document.activeElement;
    dockOpen = !!open || !!dockCard.dataset.keep; dockCard.classList.toggle('open', dockOpen);
    dockTog.setAttribute('aria-expanded', String(dockOpen));
    if (!dockOpen && isPhone() && a && a !== dockTog && dockCard.contains(a)) dockTog.focus({ preventScroll: true });   // never leave focus in a hidden part
    dockSync();
  }
  /* focus the step text; on a phone with the sheet closed, the sheet's button carries the step instead */
  function focusCard(e) {
    if (isPhone() && dockTog && !dockOpen) { dockTog.focus({ preventScroll: true }); return; }
    if (e) e.focus({ preventScroll: true });
  }
  function dockSync() {
    if (!dockCard) return;
    const next = isPhone() ? $('#tray') : hud;
    if (dockCard.nextElementSibling !== next) stage.insertBefore(dockCard,next);
    if (!isPhone()) { stage.style.removeProperty('--sheet'); return; }
    if (!dockOpen) stage.style.setProperty('--sheet', dockTog.offsetHeight + 'px');
  }
  /* one polite live region; messages sent in the same moment are read together, in order, instead of replacing each other */
  const live = (() => { const r = el('sr', '', 'div'); r.id = 'glive'; r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); let q = [], t = 0;
    return (x) => { if (!x) return; q.push(x); clearTimeout(t); r.textContent = ''; t = setTimeout(() => { r.textContent = q.join(' '); q = []; }, 80); }; })();

  /* the sound-blocked button also goes on whatever lesson card is open, so the voice can be turned on from there */
  function sblockIn(host) {
    if (!host || !Voice.blocked || host.querySelector('.sblock')) return;
    const b = el('sblock', esc(UI.blocked), 'button'); b.type = 'button';
    b.onclick = () => { Voice.unblock(); document.querySelectorAll('.sblock').forEach((x) => x.remove()); };
    host.insertBefore(b, host.firstChild);
  }
  const topCard = () => { const c = Array.from(stage.children).filter((x) => /(^| )(ov|mc|timecard|after)( |$)/.test(x.className)); const t = c[c.length - 1]; return t ? (t.querySelector('.box, .mpanel, .ahl') || t.firstElementChild || t) : null; };
  Voice.onBlocked((b) => { if (b) sblockIn(topCard()); else document.querySelectorAll('#stage > * .sblock').forEach((x) => { if (x.id !== 'gBlocked') x.remove(); }); });

  /* ---------- the ring that points at a control, the wrong-click marker, and the scroll hint ---------- */
  function targetEl(key) {
    if (!key) return null;
    let e = key.charAt(0) === '#' || key.charAt(0) === '[' ? document.querySelector(key) : (window.App && window.App.el(key));
    if (!e && window.App && key.indexOf('k:') === 0) e = document.querySelector(`#app [data-k="${key.slice(2)}"]`);
    if (e && e.tagName === 'INPUT' && (e.type === 'radio' || e.type === 'checkbox')) e = e.closest('label') || e;
    return e;
  }
  /* what a hint points at, when its own control is hidden or behind an open form: the form's Cancel (or the search, for a deal
     the list doesn't show), so a hint never points at something that isn't on screen */
  const DLGOUT = { dep: 'cancel', note: 'notecancel', slip: 'slipcancel', help: 'helpclose' };
  const shown = (e) => !!(e && e.getClientRects().length && !e.closest('[inert]'));
  function resolveKey(key) {
    if (!key || shown(targetEl(key)) || !window.App) return key;
    const A = window.App, s = A.st;
    if (s && s.dlg && DLGOUT[s.dlg] && shown(targetEl(DLGOUT[s.dlg]))) return DLGOUT[s.dlg];
    if (s && s.view === 'deals' && /^deal:/.test(key)) return 'search';
    return key;
  }
  const ROLE = { tab: 'tab', field: 'field', list: 'list', option: 'option', checkbox: 'checkbox', link: 'link', button: 'button', row: 'row' };
  /* "It's the Deposits tab." from the control's own visible name and what kind of control it is */
  function whereText(e) {
    if (!e) return '';
    const clean = (t) => String(t || '').replace(/\b(Required|\(optional\))\b/g, '').replace(/\s+/g, ' ').trim();
    let name = '', role = 'button';
    const inp = e.matches('label') ? e.querySelector('input') : e;
    if (e.querySelector && e.querySelector('.c-pr')) { name = e.querySelector('.c-pr').textContent; role = 'row'; }
    else if (inp && inp.type === 'radio') { name = e.textContent; role = 'option'; }
    else if (inp && inp.type === 'checkbox') { name = e.textContent; role = 'checkbox'; }
    else if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) { const l = e.id && document.querySelector(`label[for="${e.id}"]`); name = l ? l.textContent : (e.getAttribute('aria-label') || ''); role = e.tagName === 'SELECT' ? 'list' : 'field'; }
    else { name = e.getAttribute('aria-label') || e.textContent; role = e.getAttribute('role') === 'tab' ? 'tab' : e.tagName === 'A' ? 'link' : 'button'; }
    name = clean(name); if (!name) return '';
    return (UI.itsThe || "It's the {name} {role}.").replace('{name}', name).replace('{role}', (UI.roles || ROLE)[role] || role);
  }
  /* Show me where: the ring, and the same thing said in words */
  function point(key) { const k = resolveKey(key); ringOn(key); const t = whereText(targetEl(k)); if (t) live(t); return t; }
  let ringKey = null, ringEl = null, dirEl = null, raf = 0;
  function ringOn(key) {
    ringKey = key;
    if (!ringEl) { ringEl = el('ring'); ringEl.setAttribute('aria-hidden', 'true'); hud.appendChild(ringEl); }
    if (!raf) raf = requestAnimationFrame(follow);
  }
  function ringOff() { ringKey = null; if (ringEl) { ringEl.remove(); ringEl = null; } if (dirEl) { dirEl.remove(); dirEl = null; } cancelAnimationFrame(raf); raf = 0; }
  function follow() {
    raf = 0; if (!ringKey || !ringEl) return;
    const e = targetEl(resolveKey(ringKey));
    const hide = () => { ringEl.style.display = 'none'; if (dirEl) dirEl.style.display = 'none'; };
    if (!e || !e.getClientRects().length || e.closest('[inert]')) { hide(); raf = requestAnimationFrame(follow); return; }
    const r = rectOf(e), sc = e.closest('#content, .db, .gbody');
    let off = 0;
    if (sc) { const b = rectOf(sc); if (r.y + r.h > b.y + b.h + 2) off = 1; else if (r.y < b.y - 2) off = -1;
      if (off) {
        if (!dirEl) { dirEl = el('chipdir', `<span>${off > 0 ? 'Scroll down' : 'Scroll up'}</span>`); dirEl.setAttribute('aria-hidden', 'true'); hud.appendChild(dirEl); }
        dirEl.className = 'chipdir' + (off < 0 ? ' up' : ''); dirEl.firstChild.textContent = off > 0 ? 'Scroll down' : 'Scroll up';
        Object.assign(dirEl.style, { display: '', left: b.x + 'px', width: b.w + 'px', top: (off > 0 ? b.y + b.h - 64 : b.y) + 'px' });
      } }
    if (!off && dirEl) dirEl.style.display = 'none';
    if (off) { ringEl.style.display = 'none'; }
    else Object.assign(ringEl.style, { display: '', left: (r.x - 6) + 'px', top: (r.y - 6) + 'px', width: (r.w + 12) + 'px', height: (r.h + 12) + 'px' });
    raf = requestAnimationFrame(follow);
  }
  /* "Not this one for this step." where the click landed (or over the control, for a key press) */
  function miss(info, text, e) {
    let x, y;
    if (info && info.x && !info.kbd) { const s = stage.getBoundingClientRect(), k = scale(); x = (info.x - s.left) / k; y = (info.y - s.top) / k; }
    else if (e) { const r = rectOf(e); x = r.x + r.w / 2; y = r.y; }
    else return;
    hud.querySelectorAll('.missdot').forEach((m) => m.remove());
    const m = el('missdot', esc(text)); m.setAttribute('aria-hidden', 'true');
    m.style.left = Math.max(110, Math.min((isPhone() ? stage.clientWidth : W) - 110, x)) + 'px'; m.style.top = Math.max(40, y) + 'px';
    hud.appendChild(m);
    const pane = rectOf($('#guide')), box = rectOf(m);
    if (box.x + box.w > pane.x && box.y < pane.y + pane.h && box.y + box.h > pane.y) {
      if (isPhone()) m.style.top = (pane.y + pane.h + box.h + 12) + 'px';
      else m.style.left = (pane.x - box.w / 2 - 8) + 'px';
    }
    setTimeout(() => m.remove(), RM.matches ? 4000 : 1700);
    live(text + ' ' + whereText(e || null));
  }

  /* ---------- QA helpers (?qa=1): real clicks on real targets, after checking nothing covers them ---------- */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(fn, ms, what) {
    const t0 = performance.now(); ms = ms || 10000;
    for (;;) { const v = fn(); if (v) return v; if (performance.now() - t0 > ms) throw new Error('QA: timed out waiting for ' + (what || 'a condition')); await sleep(40); }
  }
  function desc(e) {
    if (!e) return 'nothing';
    return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : '') + (e.dataset && e.dataset.t ? `[data-t="${e.dataset.t}"]` : '');
  }
  async function click(sel) {
    const e = typeof sel === 'string' ? document.querySelector(sel) : sel, name = typeof sel === 'string' ? sel : desc(sel);
    if (!e) throw new Error('QA: target missing: ' + name);
    if (e.disabled) throw new Error('QA: target is disabled: ' + name);
    if (dockOpen && e.closest('#win')) { setDock(false); await sleep(80); }
    if (e.closest('#content, .db, .c-body, .box, .mpanel, .after, .tscroll, .gbody, .timecard, .mc')) { e.scrollIntoView({ block: 'nearest' }); await sleep(60); }
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) throw new Error('QA: target has no size: ' + name);
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) throw new Error('QA: target is off screen: ' + name);
    const top = document.elementFromPoint(x, y);
    if (!top || !(top === e || e.contains(top) || (e.tagName === 'INPUT' && top.tagName === 'LABEL' && top.contains(e)) || (e.tagName === 'INPUT' && top.closest('label') && top.closest('label').contains(e)))) throw new Error(`QA: ${name} is covered by ${desc(top)}`);
    const o = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0, detail: 1 };
    const P = window.PointerEvent || MouseEvent;
    if (e.tagName === 'SELECT' || (e.tagName === 'INPUT' && /^(text|search|date)$/.test(e.type)) || e.tagName === 'TEXTAREA') { e.focus(); return e; }
    top.dispatchEvent(new P('pointerdown', o)); top.dispatchEvent(new MouseEvent('mousedown', o));
    top.dispatchEvent(new P('pointerup', o)); top.dispatchEvent(new MouseEvent('mouseup', o));
    if (e.tagName === 'INPUT' && e !== top) e.click(); else top.dispatchEvent(new MouseEvent('click', o));
    return e;
  }
  /* choose an option in a select after checking it's on top, the way a person would */
  async function pick(sel, value) { const e = await click(sel); e.value = value; e.dispatchEvent(new Event('change', { bubbles: true })); return e; }
  async function type(sel, text) {
    const e = typeof sel === 'string' ? document.querySelector(sel) : sel; await click(e); e.focus();
    const f = document.querySelector(typeof sel === 'string' ? sel : null) || e;            // focusing can redraw (a decision card can open)
    f.value = text; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); return f;
  }
  /* QA.holds = ['name', ...] makes the autoplay wait at those points (QA.held says where) until the test sets QA.held = null */
  async function pause(name) { const Q = window.QA; if (Q && Q.holds && Q.holds.indexOf(name) >= 0) { Q.held = name; await until(() => Q.held !== name, 600000, 'the test to release ' + name); } }
  function qa(obj) { if (!QAON) return; window.QA = Object.assign(window.QA || {}, { click, until, sleep, pick, type, pause, holds: [], held: null }, obj); }

  window.Kit = { q, MODE, MUTE, FAST, QAON, SPEED, EMBED, VO, ART, VID, W, MINH, MAXH, MINK, RM, $, el, esc, IC, stage, hud, fit, scale, rectOf, isPhone, Voice, overlay, trap, report,
    toCourse, backBtn, wireBack, greeting, isolate, sblockIn, point, whereText, resolveKey, reveal: (e) => (window.App ? window.App.reveal(e) : e),
    focusIn: (e) => { if (!e) return; e.focus({ preventScroll: true }); if (window.App) window.App.reveal(e); },
    canFs, goFs, toggleFs, bar, more, setPhase, portrait, photo, clip, tray, ITEMS, DOC, amountWords, dock, setDock, focusCard, live, sleep, until, click, pick, type, desc, qa, words, textSecs,
    correct, part, complete, count, targetEl, ringOn, ringOff, miss, get ringKey() { return ringKey; },
    get dockOpen() { return dockOpen; }, setPeek(h) { if (dockPeek) { dockPeek.innerHTML = h; dockSync(); } },
    get stageH() { return stageH; }, reduced: () => RM.matches, wait: (ms) => sleep(ms / SPEED) };
})();
