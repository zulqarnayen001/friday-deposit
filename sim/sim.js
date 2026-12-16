/* Guided practice (?mode=try) and the 12.4 update practice (?mode=new).
   Carmen's card on the right (a sheet above the software on a phone) gives one step at a time. A step is either "do"
   (done in Back Office: the app tells us what happened through App.on) or "ask" (a question answered on the card; the app
   waits). Wrong clicks are stopped with a marker and a ring on the right control. Field edits inside the dialog are always
   allowed; a wrong value gets the marker and the ring when the field is left. Show me where rings the control on request,
   and after 14 s without progress Carmen offers it. */
(function () {
  'use strict';
  const K = window.Kit, A = window.App, LN = window.LINES;
  if (!K || !A || (K.MODE !== 'try' && K.MODE !== 'new')) return;
  const NEWM = K.MODE === 'new', C = LN.COACH, TQ = LN.TRYQ, UI = LN.UI, T = LN.TRY, NU = LN.NEWUI, NW = LN.NEW;
  const $ = K.$, esc = K.esc, V = K.Voice;
  const FIELD = /^(holder:\w+|hname|amount|notify|date|from:\w*|method:\w*|chq|payable:\w*|wref|more|held123)$/;

  A.mount($('#app'));
  A.reset(NEWM ? { scn: 'upd' } : { scn: 'fri' });
  K.tray.set(NEWM ? K.ITEMS.ct2291 : K.ITEMS.chq482);
  K.fit(); addEventListener('resize', K.fit);

  /* ---------- the steps ---------- */
  const fm = () => A.st.f || {};
  const isDep = () => A.st.dlg === 'dep';
  const amt = () => A.parseAmt(fm().amount);
  const flags = { looked: false, saved: false, sent: false, slipped: false, saw8: false, ans: {} };
  const TRY = [
    { id: 't1', ph: 0, allow: (a) => /^(nav:deals|back|search|deal:2611)$/.test(a),
      target() { const s = A.st; if (s.view !== 'deals') return 'nav:deals'; return /birch|2611|greene/i.test(s.q) ? 'deal:2611' : 'search'; },
      done: () => A.st.view === 'deal' && A.st.did === '2611' },
    { id: 't2', ph: 1, allow: (a) => /^tab:/.test(a), target: () => (A.st.tab !== 'summary' ? 'tab:summary' : '#trayLook'), done: () => flags.looked },
    { id: 't3', ph: 1, ask: 't3' },
    { id: 't4', ph: 2, allow: (a) => /^(tab:\w+|adddep)$/.test(a), target: () => (A.st.tab !== 'deposits' ? 'tab:deposits' : 'adddep'), done: () => isDep() },
    { id: 't5', ph: 2, ask: 't5', form: true, target: () => 'holder:ours', done: () => isDep() && fm().holder === 'ours' },
    { id: 't6', ph: 2, form: true, slow: true, target: () => 'amount', done: () => isDep() && amt() === 20000 },
    { id: 't7', ph: 2, ask: 't7', form: true, target: () => 'date', done: () => isDep() && fm().date === '2026-12-11' },
    { id: 't8', ph: 2, form: true, slow: true, target() { const x = fm(); if (x.from !== 'buyers') return 'from'; if (x.method !== 'cheque') return 'method'; if ((x.chq || '').trim() !== '000482') return 'chq'; return 'payable'; },
      done() { const x = fm(); return isDep() && x.from === 'buyers' && x.method === 'cheque' && (x.chq || '').trim() === '000482' && x.payable === 'trust'; } },
    { id: 't9', ph: 2, form: true, saves: true, target: () => 'save', done: () => flags.saved },
    { id: 't10', ph: 3, allow: (a) => a === 'sendrcpt:R-1048', target: () => 'sendrcpt:R-1048', done: () => flags.sent },
    { id: 't11', ph: 3, allow: (a) => a === 'nav:ledger' || a === 'ledfilter', target: () => (A.st.view !== 'ledger' ? 'nav:ledger' : 'ledfilter'), done: () => A.st.view === 'ledger' && A.st.ledOnly },
    { id: 't12', ph: 4, allow: (a) => /^(nav:bank|newslip|slipitem:R-1048|slipdate|slipsave|slipcancel)$/.test(a),
      target() { const s = A.st, x = fm(); if (s.dlg !== 'slip') return s.view !== 'bank' ? 'nav:bank' : 'newslip'; if (!x.items || !x.items['R-1048']) return 'slipitem:R-1048'; if (x.date !== '2026-12-14') return 'slipdate'; return 'slipsave'; },
      done: () => flags.slipped }
  ];
  const NEWS = [
    { id: 'n1', allow: (a) => /^(nav:deals|back|search|deal:2618|tab:\w+|adddep)$/.test(a),
      target() { const s = A.st; if (s.view !== 'deal' || s.did !== '2618') return s.view !== 'deals' ? 'nav:deals' : (/fenwick|2618|castillo/i.test(s.q) ? 'deal:2618' : 'search'); return s.tab !== 'deposits' ? 'tab:deposits' : 'adddep'; },
      done: () => isDep() && A.st.did === '2618' },
    { id: 'n2', form: true, slow: true, target: () => (fm().holder !== 'title' ? 'holder:title' : 'hname'), done: () => isDep() && fm().holder === 'title' && /^clearwater title$/i.test((fm().hname || '').trim()) },
    { id: 'n3', form: true, slow: true, target: () => (amt() !== 18000 ? 'amount' : 'date'), done: () => isDep() && amt() === 18000 && fm().date === '2026-12-10' },
    { id: 'n4', form: true, slow: true, target: () => 'amount', done: () => isDep() && flags.saw8 && amt() === 18000 },
    { id: 'n5', form: true, saves: true, target() { const x = fm(); if (!x.from) return 'from'; if (!x.method) return 'method'; if (x.method === 'cheque' && !(x.chq || '').trim()) return 'chq'; if (x.method === 'cheque' && x.payable !== 'trust') return 'payable'; return 'save'; },
      done: () => flags.saved }
  ];
  const S = NEWM ? NEWS : TRY;
  /* the form is right for Try's save (or New's): returns the first step whose part of the form is wrong */
  function formWrong() {
    const x = fm();
    if (NEWM) { if (x.holder !== 'title' || !/^clearwater title$/i.test((x.hname || '').trim())) return 'n2'; if (amt() !== 18000 || x.date !== '2026-12-10') return 'n3'; return null; }
    if (x.holder !== 'ours') return 't5'; if (amt() !== 20000) return 't6'; if (x.date !== '2026-12-11') return 't7';
    if (!(x.from === 'buyers' && x.method === 'cheque' && (x.chq || '').trim() === '000482' && x.payable === 'trust')) return 't8';
    return null;
  }

  /* ---------- the card ---------- */
  K.bar(NEWM ? NU.title : T.title);
  const card = $('#guide');
  card.setAttribute('aria-labelledby', 'gWho');
  card.innerHTML = `<div class="ghead">${K.portrait('carmen', 'Carmen Reyes')}<div class="who"><b id="gWho">${esc(T.who)}</b></div>
      <button class="c-ic" type="button" id="gSnd"></button><button class="c-ic" type="button" id="gRep" aria-label="${esc(UI.replay)}" title="${esc(UI.replay)}">${K.IC.replay}</button></div>
    <div class="gbody" id="gBody"></div>`;
  const body = $('#gBody'), snd = $('#gSnd');
  function sndDraw() { snd.innerHTML = V.on ? K.IC.on : K.IC.off; snd.setAttribute('aria-label', V.on ? UI.soundOff : UI.soundOn); snd.title = V.on ? UI.soundOff : UI.soundOn; }
  sndDraw(); snd.onclick = () => { V.set(!V.on); sndDraw(); };
  $('#gRep').onclick = () => V.replay();
  V.onBlocked((b) => { let x = $('#gBlocked'); if (b && !x) { x = K.el('sblock', esc(UI.blocked), 'button'); x.type = 'button'; x.id = 'gBlocked'; x.onclick = () => { V.unblock(); sndDraw(); x.remove(); }; body.insertBefore(x, body.firstChild); } else if (!b) { if (x) x.remove(); sndDraw(); } });
  K.dock(card);
  const steps = window.STEPS;
  const updateNames = [T.phases[0], steps[2].label, steps[3].label, steps[3].control[0], steps[5].control[0]];
  K.more(NEWM ? updateNames : T.phases, jump);
  const say = (t) => K.live(t);

  /* ---------- running the steps ---------- */
  let i = -1, running = false, slips = 0, askOpen = false, ringShown = false, idleT = 0, idleTok = 0, nudged = false, slowT = 0, finished = false;
  const step = () => S[i];
  function partLine(s) { return NEWM ? updateNames[i] : T.phases[s.ph]; }
  function draw() {
    const s = step(), text = (NEWM ? NW : C)[s.id], q = s.ask && TQ[s.ask];
    let h = `<div class="c-top"><p class="c-part">${esc(partLine(s))}</p></div>`;
    if (s.ask && (flags.ans[s.id] == null)) {
      h += `<p class="c-do" id="gText" tabindex="-1">${esc(text)}</p>
        <div class="rowb" role="group" aria-labelledby="gText">${q.opts.map((o, j) => `<button class="opt" type="button" data-opt="${j}"><b aria-hidden="true">${o[0]}</b><span><span class="sr">${o[0]}. </span>${esc(o[1])}</span></button>`).join('')}</div>`;
    } else if (s.ask) {
      const a = flags.ans[s.id], good = q.opts[a][2];
      h += `<p class="c-do" id="gText" tabindex="-1">${esc(text)}</p>
        <div class="rowb"><p class="opt picked ${good ? 'right' : 'wrong'}"><b aria-hidden="true">${q.opts[a][0]}</b><span><span class="sr">${q.opts[a][0]}. </span>${esc(q.opts[a][1])}</span></p></div>
        <p class="fb${good ? ' good' : ''}" id="gFb"><i aria-hidden="true">${good ? '✓' : '!'}</i><span>${esc(C[good ? q.good : q.bad])}</span></p>
        <div class="rowb">${s.contShown ? '' : `<button class="gbtn" type="button" id="gCont">${esc(UI.cont)}</button>`}${s.target && s.contShown ? `<button class="gbtn sec" type="button" id="gShow">${esc(UI.showMe)}</button>` : ''}</div>`;
    } else {
      h += `<p class="c-do" id="gText" tabindex="-1">${esc(text)}</p>`;
      if (NEWM && s.id === 'n4' && flags.saw8) h += `<p class="fb good" id="gFb"><i aria-hidden="true">✓</i><span>${esc(NW.n4_note)}</span></p>`;
      h += `<div class="rowb"><button class="gbtn sec${nudged ? ' nudge' : ''}" type="button" id="gShow">${esc(UI.showMe)}</button></div>`;
      if (nudged) h += `<p class="c-nudge">${esc(C.nudge)}</p>`;
    }
    const blk = $('#gBlocked'); body.innerHTML = h; if (blk) body.insertBefore(blk, body.firstChild);
    body.querySelectorAll('[data-opt]').forEach((b) => { b.onclick = () => answer(+b.dataset.opt); });
    const c = $('#gCont'); if (c) c.onclick = afterAnswer;
    const sh = $('#gShow'); if (sh) sh.onclick = showMe;
    K.setPeek(esc(s.ask && (flags.ans[s.id] == null) ? text : (NEWM ? NW : C)[s.id]));
    K.setPhase(NEWM ? i : s.ph);
  }
  function setAsk(open) {
    askOpen = open;
    K.isolate(!!open);
  }
  function cueAsk() { K.focusIn(body.querySelector('[data-opt], #gCont')); }
  function enter(n, quiet) {
    i = n; const s = step(); nudged = false; ringShown = false; K.ringOff(); s.contShown = false;
    clearTimeout(slowT);
    const asking = s.ask && (flags.ans[s.id] == null);
    setAsk(asking); draw(); idle();
    if (!asking && K.isPhone()) K.setDock(false);
    const id = s.id;
    if (!quiet) V.say(id, { text: (NEWM ? NW : C)[id] });
    say((NEWM ? NW : C)[id]);
    if (asking || document.activeElement === document.body || card.contains(document.activeElement)) K.focusCard($('#gText'));
    report({ step: id });
    if (!asking) setTimeout(tick, 0);
  }
  let changing = false;
  function next() {
    if (finished || changing) return;
    const s = step(), part = NEWM ? i : s.ph, last = i + 1 === S.length;
    if (!s.ask) K.correct();
    if (!last && !NEWM && S[i+1].ph === part) { enter(i+1); return; }
    clearTimeout(idleT); changing = true;
    K.part(part, (NEWM ? updateNames : T.phases)[part], () => {
      if (last) K.complete(true,finish);
      else { changing = false; enter(i + 1); }
    });
  }
  /* after each app event: is the current do step done? */
  function tick() {
    if (!running || finished || changing || askOpen) return;
    const s = step(); if (!s || !s.done) return;
    if (s.ask && (flags.ans[s.id] == null)) return;
    if (s.ask && !s.contShown && s.id !== 't5') return;           // t3 and t7 wait for Continue on the card
    if (s.done()) {
      if (s.slow) { clearTimeout(slowT); slowT = setTimeout(() => { if (step() === s && s.done()) next(); }, 700 / K.SPEED); return; }
      next(); return;
    }
    if (ringShown) {
      const key = s.target();
      if (NEWM && s.id === 'n5' && key !== K.ringKey) {
        const e = K.targetEl(key);
        if (e) K.reveal(e.closest('.fl') || e);
      }
      K.ringOn(key);
    }
  }
  function answer(j) {
    const s = step(), q = TQ[s.ask]; if (flags.ans[s.id] != null) return;
    flags.ans[s.id] = j; const good = q.opts[j][2];
    if (!good) slips++; else K.correct();
    draw();
    V.say(good ? q.good : q.bad, { text: C[good ? q.good : q.bad] });
    say(C[good ? q.good : q.bad]);
    const c = $('#gCont'); if (c) K.focusIn(c);
    report({ step: s.id, answer: q.opts[j][0], correct: !!good });
  }
  function afterAnswer() {
    const s = step();
    if (s.contShown) return;
    s.contShown = true;
    if (!s.target) { next(); return; }
    setAsk(false);                                 // t3
    if (s.done()) { next(); return; }                                  // t7 with the date already right
    draw(); idle();
    const e = K.targetEl(s.target()); if (e) { const f = e.matches('label') ? e.querySelector('input') : e; if (f) K.focusIn(f); }
    if (K.isPhone()) K.setDock(false);
  }
  function showMe() {
    const s = step(); if (!s.target) return;
    ringShown = true; K.point(s.target()); if (K.isPhone()) K.setDock(false);
    const e = K.targetEl(K.resolveKey(s.target())); if (e && e.closest('#content, .db')) K.reveal(e);
  }
  function slip(info, key) {
    slips++; ringShown = true;
    const s = step(); K.ringOn(key || (s.target ? s.target() : null));
    K.miss(info, C.wrong, K.targetEl(key || (s.target ? s.target() : '')));
    report({ step: s.id, slip: true });
  }
  /* the 14 s nudge timer starts only once nothing is speaking, so it never cuts a line off */
  function idle() {
    clearTimeout(idleT); const tok = ++idleTok;
    if (!running || finished) return;
    V.idle().then(() => {
      if (tok !== idleTok) return;
      idleT = setTimeout(() => {
        const s = step(); if (!s || askOpen || nudged || finished || document.querySelector('.ov')) return;
        if (V.busy) { idle(); return; }
        nudged = true; draw(); V.say('nudge', { text: C.nudge }); say(C.nudge);
      }, 14000 / K.SPEED);
    });
  }
  ['pointerdown', 'keydown'].forEach((ev) => K.stage.addEventListener(ev, () => { if (running && !finished && !nudged) idle(); }, true));

  /* ---------- what the app asks before acting ---------- */
  let lastInfo = {}, invalidBankDate = '';
  A.on('act', (act, info) => {
    lastInfo = info || {};
    if (!running || finished) return !running ? false : true;
    if (/^help/.test(act)) return true;
    if (A.st.dlg === 'help') return true;
    const s = step();
    if (askOpen) { cueAsk(); if (FIELD.test(act)) setTimeout(() => A.render(), 0); return false; }
    if (A.st.dlg === 'dep') {
      if (FIELD.test(act)) return true;
      if (act === 'cancel') { setTimeout(() => { if (!isDep()) enter(S.findIndex((x) => x.id === (NEWM ? 'n1' : 't4')), true); }, 0); return true; }
      if (act === 'save') {
        if (!s.saves) { slip(info, s.target()); return false; }
        const w = formWrong(); if (w) { const j = S.findIndex((x) => x.id === w); enter(j); ringShown = true; K.ringOn(S[j].target()); slips++; return false; }
        return true;
      }
    }
    if (act === 'slipcancel') return true;
    if (act === 'slipsave' && s.id === 't12') { const x = fm(); if (!x.items || !x.items['R-1048'] || x.date !== '2026-12-14') { if (!invalidBankDate || invalidBankDate !== x.date || s.target() !== 'slipdate') slip(info, s.target()); return false; } return true; }
    if (s.allow && s.allow(act)) return true;
    slip(info, s.target ? s.target() : null);
    if (act === 'search') setTimeout(() => A.render(), 0);
    return false;
  });
  /* field values: a wrong one gets the marker when the field is committed (changed, or left) */
  A.on('form', (field) => {
    if (!running || finished) return;
    const s = step(), x = fm(), commit = !!lastInfo.commit || /^(holder|from|method|payable)$/.test(field);
    if (NEWM) {
      if (s.id === 'n4' && field === 'amount' && !flags.saw8 && A.shortInfo(x).show && amt() === 8000) {
        flags.saw8 = true; draw(); V.say('n4_note', { text: NW.n4_note }); say(NW.n4_note);
      }
      if (commit && s.id === 'n2' && field === 'holder' && x.holder !== 'title') slip(lastInfo, 'holder:title');
    } else if (commit && s.form && !askOpen) {
      let bad = null;
      if (field === 'holder' && x.holder !== 'ours') bad = 'holder:ours';
      else if (field === 'amount' && i >= 5 && x.amount !== '' && amt() !== 20000) bad = 'amount';
      else if (field === 'date' && x.date !== '2026-12-11') bad = 'date';
      else if (field === 'from' && x.from && x.from !== 'buyers') bad = 'from';
      else if (field === 'method' && x.method && x.method !== 'cheque') bad = 'method';
      else if (field === 'chq' && i >= 7 && (x.chq || '').trim() && (x.chq || '').trim() !== '000482') bad = 'chq';
      else if (field === 'payable' && x.payable === 'other') bad = 'payable';
      if (bad) slip(lastInfo, bad);
    }
    if (!NEWM && field === 'slipdate') {
      if (x.date === '2026-12-14') {
        invalidBankDate = '';
        K.hud.querySelectorAll('.missdot').forEach(m => m.remove());
        if (K.ringKey === 'slipdate') K.ringOff();
      } else if (commit && x.date && x.date !== invalidBankDate) {
        invalidBankDate = x.date;
        slip(lastInfo,'slipdate');
      }
    }
    tick();
  });
  A.on('saved', () => { flags.saved = true; tick(); });
  A.on('sent', () => { flags.sent = true; tick(); });
  A.on('slipped', (sl) => { if (sl.items.includes('R-1048') && sl.date === '2026-12-14') flags.slipped = true; tick(); });
  A.on('render', () => setTimeout(tick, 0));
  A.on('did', () => setTimeout(tick, 0));
  K.tray.onLook((w) => { if (w === 'closed' && running && step() && step().id === 't2') { flags.looked = true; setTimeout(tick, 0); } });

  const report = (o) => K.report(Object.assign({ mode: K.MODE }, o));

  /* ---------- start and finish ---------- */
  function miniDialogs() {
    /* one comparison at full size: one switch shows the top of one release's Add deposit form at a time,
       cropped to the part that changed, with that part ringed. The forms are drawn by the app itself. */
    const keep = A.snapshot(); A.cfg.noFocus = true; A.cfg.cap = true;
    const grab = (rel) => { A.reset({ scn: 'upd', deal: '2618', tab: 'deposits', rel }); A.exec('adddep', { quiet: true }); if (rel === '12.3') A.exec('more', { quiet: true });
      const b = document.querySelector('#app .dlg-box'); const h = b ? b.outerHTML : ''; A.closeDialog(); return h; };
    const h3 = grab('12.3'), h4 = grab('12.4');
    A.restore(keep); A.cfg.noFocus = false; A.cfg.cap = false;
    const clean = (h) => h.replace(/\s(id|for|data-t|data-k|aria-labelledby|aria-describedby|aria-controls|aria-expanded|role|tabindex)="[^"]*"/g, '').replace(/<(input|select|button|textarea)\b/g, '<$1 disabled tabindex="-1" aria-label="Example field"');
    const crop = (h, r124) => {
      const t = document.createElement('div'); t.innerHTML = clean(h);
      t.querySelectorAll('.dact, .g2, .block, .errsum').forEach((e) => e.remove());
      if (r124) { const a = t.querySelector('.amt'); if (a) a.remove(); const m = t.querySelector('.hold'); if (m) m.classList.add('moved'); }
      else { const m = t.querySelector('.more'); if (m) { m.classList.add('moved'); m.insertAdjacentHTML('beforebegin', '<div class="cut"></div>'); } }
      return t.innerHTML;
    };
    return `<div class="cmp" id="cmp"><button type="button" class="cmpsw" aria-pressed="true">
        <span class="csw">${esc(NU.before)}</span><span class="csw">${esc(NU.after)}</span></button>
      <div class="cview" aria-hidden="true"><div class="crop" data-rel="12.3" hidden>${crop(h3, false)}</div><div class="crop" data-rel="12.4">${crop(h4, true)}</div></div></div>`;
  }
  function cmpWire(root) {
    const b = root.querySelector('.cmpsw');
    const pick = now => {
      b.setAttribute('aria-pressed', String(now));
      root.querySelectorAll('.crop').forEach(c => { c.hidden = (c.dataset.rel === '12.4') !== now; });
    };
    const flip = () => pick(b.getAttribute('aria-pressed') !== 'true');
    b.onclick = e => e.detail && e.target.matches('.csw') ? pick(e.target === b.lastElementChild) : flip();
    b.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Home' || e.key === 'End') pick(e.key === 'End'); else flip();
    };
  }
  function start() {
    const text = NEWM ? NW.n_intro : C.intro;
    const intro = NEWM
      ? `<h2 id="ovT">${esc(NU.startTitle)}</h2><p class="say">${esc(text)}</p>${miniDialogs()}
        <p class="sr">${esc(NU.before)} and ${esc(NU.after)}: the question about who holds the deposit has moved from More options to the top of the form.</p>`
      : `<div class="greeting">${K.portrait('carmen', T.who)}<div><h2 id="ovT">${esc(T.who)}</h2>${esc(T.role)}</div></div><p class="say">${esc(text)}</p>`;
    const ov = K.overlay(`${intro}<div class="btns"><button class="go" type="button" id="ovStart">${esc(UI.start)}</button></div>
      ${NEWM ? '' : '<p class="fine">Carmen talks you through each step. You can turn her voice off with the speaker button.</p>'}
      <p class="fine">${esc(UI.disclaimer)}</p>`, { cls: 'start', focus: '#ovStart' });
    if (NEWM) cmpWire($('#cmp'));
    $('#ovStart').onclick = async () => {
      report({ started: true });
      await K.greeting(ov, NEWM ? 'n_intro' : 'intro', text);
      running = true;
      enter(0); K.focusCard($('#gText'));
    };
  }
  function jump(part) {
    changing = false; running = false; V.stop(); setAsk(false); clearTimeout(slowT);
    Object.assign(flags, { looked:false, saved:false, sent:false, slipped:false, saw8:false, ans:{} });
    const deal = NEWM ? '2618' : '2611';
    A.reset({ scn: NEWM ? 'upd' : 'fri', deal: part ? deal : null, tab: NEWM || part >= 3 ? 'deposits' : 'summary' });
    if (NEWM && part || !NEWM && part >= 3) {
      A.exec('adddep', {quiet:true});
      if (!NEWM) {
        Object.assign(fm(), {holder:'ours',amount:'20000',date:'2026-12-11',from:'buyers',method:'cheque',chq:'000482',payable:'trust'});
        A.exec('save', {quiet:true});
        if (part === 4) A.exec('sendrcpt:R-1048', {quiet:true});
      } else {
        if (part >= 2) Object.assign(fm(), {holder:'title', hname:'Clearwater Title'});
        if (part >= 3) Object.assign(fm(), {amount:'18000',date:'2026-12-10'});
        A.render();
      }
    }
    running = true; enter(NEWM ? part : S.findIndex(s => s.ph === part)); K.focusCard($('#gText'));
  }
  function finish() {
    finished = true; running = false; K.ringOff(); setAsk(false); clearTimeout(idleT);
    K.setPhase(5);
    const line = NEWM ? 'n_done' : 'done', text = NEWM ? NW.n_done : C.done;
    const sl = NEWM ? '' : `<p>${esc(slips ? T.slipsN.replace('{n}', slips === 1 ? 'once' : slips === 2 ? 'twice' : slips + ' times') : T.slips0)}</p>`;
    const ov = K.overlay(`<p class="eyebrow">${esc(NEWM ? NU.complete : T.complete)}</p>
      <div class="hello"><div class="face" id="ovFace"></div><div><h2 id="ovT" tabindex="-1">${esc(NEWM ? NU.doneTitle : T.doneTitle)}</h2>
      <p class="say"><b>${esc(T.who)}</b>${esc(text)}</p>${sl}
      <div class="btns">${K.backBtn().replace('go alt', 'go')}<button class="${K.EMBED ? 'lnk' : 'go'}" type="button" id="ovAgain" >${esc(NEWM ? NU.again : T.again)}</button></div></div></div>
      <p class="fine">${esc(UI.disclaimer)}</p>`, { cls: 'done', focus: '#ovT' });
    $('#ovAgain').onclick = () => { V.stop(); location.reload(); }; K.wireBack(ov);
    K.clip($('#ovFace'), null, { line, text, still: 'carmen', ini: 'CR' });
    report({ done: true, score: null, passed: true, matches: null, slips, checks: [] });
  }

  /* ---------- QA (?qa=1): the whole run by real clicks ---------- */
  K.qa({
    state: () => A.state(), slipsNow: () => slips, stepNow: () => step() && step().id,
    async autoplay(mode) {
      const Q = window.QA, W = (fn, what, ms) => Q.until(fn, ms || 30000, what);
      await Q.pause('start'); await Q.click('#ovStart'); await W(() => running && step(), 'step 1'); await Q.pause('first');
      if (NEWM) {
        await Q.click(A.sel('deal:2618')); await Q.click(A.sel('tab:deposits')); await Q.click(A.sel('adddep'));
        await W(() => step().id === 'n2', 'n2'); await Q.pause('n2'); await Q.click(A.sel('holder:title')); await Q.type(A.sel('hname'), 'Clearwater Title');
        await W(() => step().id === 'n3', 'n3'); await Q.pause('n3'); await Q.type(A.sel('amount'), '18000');
        await W(() => step().id === 'n4', 'n4'); await Q.type(A.sel('amount'), '8000'); await W(() => flags.saw8, 'banner'); await Q.pause('n4'); await Q.type(A.sel('amount'), '18000');
        await W(() => step().id === 'n5', 'n5'); await Q.pause('n5'); await Q.pick(A.sel('from'), 'buyers'); await Q.pick(A.sel('method'), 'wire'); await Q.click(A.sel('save'));
      } else {
        await Q.type('#dSearch', 'Birchmount'); await Q.click(A.sel('deal:2611'));
        await W(() => step().id === 't2', 't2'); await Q.pause('t2'); await Q.click('#trayLook'); await W(() => $('#lookC'), 'Look closer'); await Q.pause('look'); await Q.click('#lookC');
        await W(() => step().id === 't3', 't3'); await Q.pause('t3'); await Q.click('[data-opt="0"]'); await Q.pause('t3fb'); await Q.click('#gCont');
        await W(() => step().id === 't4', 't4'); await Q.pause('t4'); await Q.click(A.sel('tab:deposits')); await Q.click(A.sel('adddep'));
        await W(() => step().id === 't5', 't5'); await Q.pause('t5'); await Q.click('[data-opt="2"]'); await Q.pause('t5fb'); await Q.click('#gCont'); await Q.click(A.sel('holder:ours'));
        await W(() => step().id === 't6', 't6'); await Q.pause('t6'); await Q.type(A.sel('amount'), '20000');
        await W(() => step().id === 't7', 't7'); await Q.pause('t7'); await Q.click('[data-opt="0"]'); await Q.pause('t7fb'); await Q.click('#gCont');
        await W(() => step().id === 't8', 't8'); await Q.pause('t8'); await Q.pick(A.sel('from'), 'buyers'); await Q.pick(A.sel('method'), 'cheque');
        await Q.type(A.sel('chq'), '000482'); await Q.pick(A.sel('payable'), 'trust');
        await W(() => step().id === 't9', 't9'); await Q.pause('t9'); await Q.click(A.sel('save'));
        await W(() => step().id === 't10', 't10'); await Q.pause('t10'); await Q.click(A.sel('sendrcpt:R-1048'));
        await W(() => step().id === 't11', 't11'); await Q.click(A.sel('nav:ledger')); await Q.click(A.sel('ledfilter'));
        await W(() => step().id === 't12', 't12'); await Q.pause('t11'); await Q.click(A.sel('nav:bank')); await Q.click(A.sel('newslip'));
        await Q.click(A.sel('slipitem:R-1048')); await Q.type(A.sel('slipdate'), '2026-12-14'); await Q.pause('t12'); await Q.click(A.sel('slipsave'));
      }
      await W(() => finished && $('#ovAgain'), 'the finish card'); await Q.pause('done');
      return { mode: K.MODE, done: true, slips, deposits: A.state().deposits.length };
    }
  });

  start();
})();
