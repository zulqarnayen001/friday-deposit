/* On your own: Monday (?mode=do). No coach steps: four arrivals, three conversations with a decision each, a replacement cheque
   if you sent the first one back, and the bank run. The app is free to use; nothing is blocked and nothing the learner saves is
   ever changed by the lesson. The live meter and Tuesday's outcome are computed from App.state() against what actually arrived.
     Truth per deal (the buyers' money that actually arrived and that we must hold in trust):
       2609 Osprey 15,000 (Dec 3) · 2611 Birchmount 20,000 (Friday's cheque; an advance moved out of trust doesn't change what we owe)
       2614 Alder 15,000 from 9:05 · 2615 Quarry: 12,000 once the replacement arrives (path A), 12,000 from 10:20 if the endorsed
       cheque was kept (path B), 0 if it was "recorded for now" (path C: nothing that can be banked) · 2616 Larch 0 (Stonebridge holds it)
       2618 Fenwick 0 (Clearwater Title holds it)
     Ledger per deal = deposits recorded as held in our trust account minus money moved out.
     Money in and money out are reconciled separately for each deal, in whole cents: Off = the sum over every deal of
     |money in on the ledger - money that arrived| + |money out on the ledger - 0| (nothing may leave trust on Monday), so a
     made-up receipt can never hide a withdrawal. "They match" when Off is 0.
   Ten checks of 10 points; a hint on a check's step caps it at 5. Pass = 80 or more AND the ledger matches. */
(function () {
  'use strict';
  const K = window.Kit, A = window.App, LN = window.LINES;
  if (!K || !A || K.MODE !== 'do') return;
  const DO = LN.DO, DV = LN.DOVO, OC = LN.OUTCOMES, UI = LN.UI, AF = DO.after;
  const $ = K.$, esc = K.esc, V = K.Voice, money = A.money, IT = K.ITEMS;
  const TODAY = '2026-12-14';

  A.mount($('#app'));
  A.reset({ scn: 'mon' });
  K.tray.set(null);
  K.fit(); addEventListener('resize', K.fit);
  K.bar(DO.barTitle);

  /* ---------- the learner's run (everything the lesson knows besides the records) ---------- */
  const fresh = () => ({ dec: {}, decMs: {}, hints: {}, checks: Array(10).fill(null), ms: Array(10).fill(null), t0: 0, repMs: null, edited: {}, arrived: { a1: false, a2: false, rep: false }, at: -1, firstSave: false, lena: false, done: false, fixing: false, score: 0 });
  let run = fresh();
  const snaps = [];
  let attempt = 1;                         // goes up by one after each replay or Fix it; sent with every result
  A.cfg.noteText = (id) => (id === '2615' && run.dec[2] === 'A' ? DO.noteSuggest : null);

  const NAMES = { carmen: 'Carmen Reyes', lena: 'Lena Ortiz', marcus: 'Marcus Bell', helen: 'Helen Okafor', you: 'You' };
  const NAMEDEAL = {}; A.DEALS.forEach((d) => { NAMEDEAL[d.id] = d.prop; });
  const C = A.cents;
  const isStone = (n) => ['stonebridge realty', 'stonebridge'].includes(String(n || '').trim().toLowerCase());

  /* ---------- truth, ledger, the meter ---------- */
  function truthOf(id) {
    if (id === '2609') return 15000;
    if (id === '2611') return 20000;
    if (id === '2614') return run.arrived.a1 ? 15000 : 0;
    if (id === '2615') { const d = run.dec[2]; if (d === 'A') return run.arrived.rep ? 12000 : 0; if (d === 'B') return 12000; return 0; }
    return 0;
  }
  /* in whole cents */
  const inOf = (s, id) => s.deposits.filter((d) => d.deal === id && d.holder === 'ours').reduce((a, d) => a + C(d.amount), 0);
  const outOf = (s, id) => s.moves.filter((m) => m.deal === id).reduce((a, m) => a + C(m.amount), 0);
  const offOf = (s, id) => Math.abs(inOf(s, id) - C(truthOf(id))) + outOf(s, id);
  /* in dollars, for what's shown */
  function ledgerOf(s, id) { return (inOf(s, id) - outOf(s, id)) / 100; }
  function meterNow() {
    const s = A.state(); let led = 0, tru = 0, off = 0;
    A.DEALS.forEach((d) => { led += inOf(s, d.id) - outOf(s, d.id); tru += C(truthOf(d.id)); off += offOf(s, d.id); });
    return { led: led / 100, tru: tru / 100, off: off / 100, s };
  }

  /* ---------- the Your Monday card ---------- */
  const card = $('#guide');
  card.setAttribute('aria-labelledby', 'dTitle');
  const MEDAL = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 2h4l1 3 1-3h4l-3 7.200A6 6 0 1 1 9.900 9.200zm5 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 1.600.900 1.900 2 .300-1.500 1.400.400 2L12 17.200l-1.800 1 .400-2-1.500-1.400 2-.300z"/></svg>';
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
  card.innerHTML = `<div class="ghead">${K.portrait('carmen', NAMES.carmen)}<h2 id="dTitle">${esc(NAMES.carmen)}</h2>
      <button class="c-ic" type="button" id="gSnd"></button><button class="c-ic" type="button" id="gRep" aria-label="${esc(UI.replay)}" title="${esc(UI.replay)}">${K.IC.replay}</button></div>
    <div class="gbody" id="dBody"><section class="dsec dnext" id="dNext" aria-labelledby="dLab"></section>
      <p class="dscore" id="dScore" role="status" aria-atomic="true"><span id="dMeter"></span> <span class="score-total">· ${esc(DO.scoreLabel)} <b id="dPts" aria-hidden="true">0</b><span class="sr" id="dPtsText">0</span></span></p></div>`;
  const snd = $('#gSnd');
  function sndDraw() { snd.innerHTML = V.on ? K.IC.on : K.IC.off; snd.setAttribute('aria-label', V.on ? UI.soundOff : UI.soundOn); snd.title = V.on ? UI.soundOff : UI.soundOn; }
  sndDraw(); snd.onclick = () => { V.set(!V.on); sndDraw(); };
  $('#gRep').onclick = () => V.replay();
  V.onBlocked((b) => { let x = $('#gBlocked'); const bd = $('#dBody'); if (b && !x) { x = K.el('sblock', esc(UI.blocked), 'button'); x.type = 'button'; x.id = 'gBlocked'; x.onclick = () => { V.unblock(); sndDraw(); x.remove(); }; bd.insertBefore(x, bd.firstChild); } else if (!b) { if (x) x.remove(); sndDraw(); } });
  K.dock(card);
  K.more(DO.chips, n => {
    V.stop(); hintOff(); A.cfg.reviseSlip = false; waiter = lenaGo = hintFn = null;
    K.isolate(false); K.setDock(false);
    if (snaps[n]) { replay(n); return; }
    A.closeDialog(); day(n);
  });

  /* the next-task panel: what to do now, the slip lines after a save, the hint, and the button that ends the arrival */
  let task = { lab: '', text: '', msgs: [], btn: null, hint: false, hintFor: null };
  let over = false;
  function setOver(active) {
    over = active;
    card.classList.toggle('listening', !!active);
    drawNext(); drawMeter();
  }
  function drawNext() {
    const n = $('#dNext'), used = task.hintFor != null && run.hints[task.hintFor];
    const a = document.activeElement, had = a && a.id && n.contains(a) ? a.id : null;   // a redraw never drops focus
    const refocus = () => { if (!had) return; const e = $('#' + had) || $('#dDone') || $('#dTask'); K.focusIn(e); };
    if (!over && task.btn === 'next') {
      K.isolate(!task.warning);
      if (task.warning && K.isPhone()) K.setDock(true);
    }
    if (over) {
      n.className = 'dsec dnext';
      const progress = run.at <= 4 ? labOf(run.at, DO.chips[run.at - 1]) : task.lab;
      n.innerHTML = `<p class="dnl" id="dLab" tabindex="-1">${esc(progress)}</p>`;
      K.setPeek(esc(progress)); return;
    }
    n.className = 'dsec dnext' + (task.btn === 'next' && !task.warning ? ' go' : '');
    /* Done or Continue with a form still open asks first */
    const ask = task.confirm ? `<p class="dmsg slip dconf" id="dConfQ">${A.IC.warn}<span>${esc(DO.closeQ)}</span></p>
      <div class="dacts" role="group" aria-labelledby="dConfQ"><button class="gbtn sec" type="button" id="dYes">${esc(DO.closeYes)}</button><button class="gbtn sec" type="button" id="dNo">${esc(DO.closeNo)}</button></div>` : '';
    n.innerHTML = `<p class="dnl" id="dLab" tabindex="-1">${esc(task.lab)}</p><p class="dtask" id="dTask" tabindex="-1">${esc(task.text)}</p>
      ${task.msgs.map((m) => `<p class="dmsg ${m[0]}">${m[0] === 'ok' ? A.IC.check : m[0] === 'slip' ? A.IC.warn : A.IC.note}<span>${esc(m[1])}</span></p>`).join('')}
      ${task.warning ? '<p class="correction">' + esc(DO.correction) + '</p>' : ''}
      ${ask || `<div class="dacts">
        ${task.btn ? `<button class="gbtn${task.btn === 'next' && !task.warning ? '' : ' sec'}" type="button" id="dDone">${esc(task.warning ? DO.moveOn : task.btn === 'next' ? DO.nextBtn : task.btn === 'back' ? AF.back : DO.doneBtn)}</button>` : ''}
        ${task.hint ? `<div class="hint-line"><button class="lnk" type="button" id="dHint">${esc(DO.hint)}</button><span>${esc(used ? DO.hintUsed : DO.hintLabel)}</span></div>` : ''}</div>`}`;
    const h = $('#dHint'); if (h) h.onclick = useHint;
    const d = $('#dDone'); if (d) d.onclick = () => {
      if (A.st.dlg === 'help') A.closeDialog();
      if (A.st.dlg) { task.confirm = true; drawNext(); K.focusIn($('#dYes')); K.live(DO.closeQ); return; }
      if (task.onDone) task.onDone(); };
    const y = $('#dYes'); if (y) y.onclick = () => { task.confirm = false; A.closeDialog(); if (task.onDone) task.onDone(); };
    const no = $('#dNo'); if (no) no.onclick = () => { task.confirm = false; drawNext(); const t = document.querySelector('#app #dlgT'); if (t) K.focusIn(t); };
    K.setPeek(esc(task.text));
    if (task.btn === 'next' && !task.confirm) K.focusIn($('#dDone'));
    refocus();
  }
  function setTask(o) { task = Object.assign({ lab: task.lab, text: '', msgs: [], btn: null, hint: false, hintFor: null, onDone: null, confirm: false }, o); drawNext(); }
  function ledgerLine(off) {
    return off ? 'Ledger is off by ' + money(off) : 'Ledger matches the money ✓';
  }
  function drawMeter() {
    const m = $('#dMeter'), off = meterNow().off, label = ledgerLine(off);
    m.classList.toggle('off', !!off);
    if (m.dataset.off != null && m.dataset.off !== String(!!off) && !K.RM.matches && !K.FAST)
      m.animate([{opacity:1},{opacity:.76},{opacity:1}],380);
    m.dataset.off = String(!!off);
    if (m.textContent !== label) m.textContent = label;
  }
  function checksHtml() {
    return DO.checks.map((c, j) => { const r = run.checks[j];
      const cls = r == null ? 'wait' : r === 10 ? 'ok' : r === 5 ? 'half' : 'slip';
      const icon = r == null ? (j + 1) : r === 10 ? A.IC.check : r === 5 ? '½' : '×';
      const sr = r == null ? 'not scored yet' : r + ' of 10 points';
      return `<li class="${cls}"><span class="ci" aria-hidden="true">${icon}</span><span class="cl">${esc(c)}<span class="sr">: ${sr}</span></span>${r == null ? '' : `<span class="cp2" aria-hidden="true">${r}</span>`}</li>`; }).join('');
  }
  function drawChecks() {
    $('#dPtsText').textContent = run.score;
    K.count($('#dPts'),run.score);
  }
  /* a badge is never earned for work that was skipped: trust needs checks 4 and 8, dates needs checks 1, 6, 7 and 10 (with or
     without a hint) */
  function badgesNow() {
    const v = meterNow(), got = (js) => js.every((j) => run.checks[j] > 0);
    return [v.off === 0, got([3, 7]) && !v.s.moves.length, got([0, 5, 6, 9])];
  }
  function drawBadges(final) {
    const bb = $('#dBadges'); if (!bb) return;
    const b = final ? badgesNow() : [false, false, false];
    bb.innerHTML = DO.badges.map((t, j) => `<li class="${b[j] ? 'on' : ''}"><span class="medal${b[j] ? ' on' : ''}">${MEDAL}${b[j] ? '' : LOCK}</span><span>${esc(t)}<span class="sr">: ${b[j] ? AF.earned : AF.locked}</span></span></li>`).join('');
  }
  /* ms: time on the check, from when its task or question was put to the learner to the action that settled it (null when the
     learner never reached it) */
  function addPoints(j, pts, ms) {
    if (run.checks[j] != null) return;
    run.checks[j] = pts; run.score = run.checks.reduce((a, x) => a + (x || 0), 0);
    run.ms[j] = ms == null ? null : Math.max(1, Math.round(ms));
    drawChecks();
    K.live(`${DO.checks[j]}: ${pts} of 10. ${DO.scoreLabel} ${run.score} ${DO.of100}.`);
  }
  const pts = (ok, j) => (ok ? (run.hints[j] ? 5 : 10) : 0);
  drawChecks(); drawBadges(false);

  /* ---------- the hint: the next control for this arrival, ringed (it follows as the learner goes) ---------- */
  function inDeal(id) {
    const s = A.st;
    if (s.dlg && s.dlg !== 'help' && s.f && s.f.deal && s.f.deal !== id) return s.dlg === 'dep' ? 'cancel' : 'notecancel';
    if (s.dlg === 'slip') return 'slipcancel';
    if (s.view !== 'deal' || s.did !== id) { if (s.view !== 'deals') return 'nav:deals'; return A.el('deal:' + id) ? 'deal:' + id : 'search'; }
    if (s.tab !== 'deposits' && !s.dlg) return 'tab:deposits';
    return null;
  }
  function depPath(id, w) {
    const p = inDeal(id); if (p) return p;
    if (A.st.dlg !== 'dep') return 'adddep';
    const x = A.st.f;
    if (x.holder !== w.holder) return 'holder:' + w.holder;
    if (w.holder !== 'ours' && !x.hname.trim()) return 'hname';
    if (A.parseAmt(x.amount) !== w.amount) return 'amount';
    if (w.notify && A.shortInfo(x).show && !x.notify) return 'notify';
    if (x.date !== w.date) return 'date';
    if (x.from !== 'buyers') return 'from';
    if (!x.method || (w.method && x.method !== w.method)) return 'method';
    if (x.method === 'cheque' && x.chq.trim() !== (w.chq || x.chq.trim() || '?')) return 'chq';
    if (x.method === 'cheque' && x.payable !== 'trust') return 'payable';
    return 'save';
  }
  let hintOn = false, hintFn = null;
  function useHint() {
    if (!hintFn) return;
    if (task.hintFor != null && !run.hints[task.hintFor] && run.checks[task.hintFor] == null) run.hints[task.hintFor] = true;
    hintOn = true; drawNext(); K.point(hintFn()); if (K.isPhone()) K.setDock(false);
    const e = K.targetEl(K.resolveKey(hintFn())); if (e && e.closest('#content, .db')) K.reveal(e);
  }
  function hintOff() { hintOn = false; K.ringOff(); }
  A.on('render', () => { if (hintOn && hintFn) K.ringOn(hintFn()); drawMeter(); });
  A.on('form', () => { if (hintOn && hintFn) K.ringOn(hintFn()); });               // typed fields move the hint on too
  A.on('moved', () => { drawMeter(); });

  /* ---------- modal pieces on the stage: time cards, moment and decision cards, the outcome ---------- */
  function modal(node, focusSel) {
    const back = document.activeElement;
    const others = Array.from(K.stage.children).filter((c) => !c.hasAttribute('inert'));
    others.forEach((c) => c.setAttribute('inert', ''));
    K.stage.appendChild(node); K.trap(node); K.sblockIn(node.querySelector('.mpanel, .ahl') || node.firstElementChild);
    const f = focusSel && node.querySelector(focusSel); if (f) K.focusIn(f);
    node.close = (restore) => { node.remove(); others.forEach((c) => c.removeAttribute('inert')); if (restore !== false && back && back.focus && document.contains(back) && !back.closest('[inert]')) back.focus({ preventScroll: true }); };
    return node;
  }
  const once = (el, ev) => new Promise((r) => el.addEventListener(ev, r, { once: true }));
  function timeCard(t, o) {
    K.isolate(false);
    o = o || {};
    const n = K.el('timecard', `<div>${o.lab ? `<p class="arr">${esc(o.lab)}</p>` : ''}<b id="tcT">${esc(t[0])}</b><span class="what">${esc(t[1])}</span>
      <button class="tcb" type="button" id="tcGo">${esc(DO.nextBtn)}</button></div>`);
    n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-labelledby', 'tcT');
    setOver(true);
    modal(n, '#tcGo');

    return once(n.querySelector('#tcGo'), 'click').then(() => { V.stop(); n.close(false);
      setOver(false);
      setTask({ lab: o.lab || task.lab, text: t[1] });     // the side panel moves on to the new arrival, so it never shows the last one's Continue
    });
  }
  function bubble(who, text, me) {
    return `<p class="bub${me ? ' me' : ''}">${me ? '' : K.portrait(who, NAMES[who])}<span><b>${esc(NAMES[who])}</b>${esc(text)}</span></p>`;
  }
  /* a moment: a picture or a clip on the left, the lines on the right, then (optionally) a decision with its consequence.
     o = { lab, pic: { doc: item } | { still } | { clip }, lines: [[who, id, text, clipId?]], dec: { n, q, opts: ['A','B','C'] } } */
  async function moment(o) {
    const n = K.el('mc', `<div class="mpic" id="mcPic"></div><div class="mpanel"><div class="sr"><p class="mlab" id="mcT">${esc(o.lab)}</p></div>
      <div id="mcFeed"></div><div class="mbtn" id="mcBtns"><button class="gbtn sec" type="button" id="mcSkip">${esc(DO.skip)}</button></div></div>`);
    n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-labelledby', 'mcT');
    modal(n, '#mcSkip');
    const pic = n.querySelector('#mcPic'), feed = n.querySelector('#mcFeed'), btns = n.querySelector('#mcBtns');
    n.querySelector('#mcSkip').onclick = () => V.stop();
    /* the receipt or cheque itself is real text, so a screen reader gets it at the moment it's shown */
    const showPic = (p) => { if (p.doc) pic.innerHTML = `<div class="docv" role="region" tabindex="0" aria-label="${esc(p.doc.title)}">${K.DOC[p.doc.kind](p.doc)}</div><p class="alt" aria-hidden="true">${esc(p.doc.title)}</p>`; else pic.innerHTML = K.photo(p.still, { ini: p.ini || '', cls: '' }); };
    const play = (line, clipId) => {
      if (clipId) return K.clip(pic, clipId, { text: line[2], ini: NAMES[line[0]].split(' ').map((w) => w[0]).join('') });
      return V.say(line[1], { wait: true, text: line[2] });
    };
    if (o.pic) showPic(o.pic);
    for (const line of o.lines) {
      setOver(true);
      feed.insertAdjacentHTML('beforeend', bubble(line[0], line[2])); const b = feed.lastElementChild; b.classList.add('speaking');
      K.live(NAMES[line[0]] + ': ' + line[2]);
      await play(line, line[3]); b.classList.remove('speaking');
    }
    let pick = null;
    if (o.dec) {
      const D = o.dec;
      btns.innerHTML = '';
      n.querySelector('.mpanel').insertAdjacentHTML('beforeend', `<p class="mq" id="mcQ" tabindex="-1">${esc(DV[D.q])}</p><div class="mopts" role="group" aria-labelledby="mcQ">${['A', 'B', 'C'].map((k) =>
        `<button class="mopt" type="button" data-dec="${k}"><span class="who" aria-hidden="true"><b>${k}</b></span><span><span class="sr">${k}. ${esc(DO.youSay)}: </span>${esc(DV['dec' + D.n + '_' + k])}</span></button>`).join('')}</div>`);
      K.focusIn(n.querySelector('#mcQ'));
      n.setAttribute('aria-labelledby', 'mcQ');
      V.say(D.q, { text: DV[D.q] });
      const tq = performance.now();
      pick = await new Promise((r) => n.querySelectorAll('[data-dec]').forEach((b) => { b.onclick = () => r(b.dataset.dec); }));
      run.decMs[D.n] = performance.now() - tq;
      if (pick === D.right) K.correct();
      n.querySelectorAll('[data-dec]').forEach(b => { b.disabled = true; });
      V.stop(); n.classList.add('picked',pick === D.right ? 'right' : 'wrong'); n.querySelector('.mpanel').appendChild(btns);
      btns.innerHTML = `<button class="gbtn sec" type="button" id="mcSkip">${esc(DO.skip)}</button>`; n.querySelector('#mcSkip').onclick = () => V.stop(); K.focusIn(n.querySelector('#mcSkip'));
      run.dec[D.n] = pick; if (D.onPick) D.onPick(pick);
      const you = DV['dec' + D.n + '_' + pick];
      btns.insertAdjacentHTML('beforebegin', bubble('you', you, true)); K.live(NAMES.you + ': ' + you);
      await V.say('dec' + D.n + '_' + pick, { wait: true, text: you });
      const c = D.after(pick);                                   // { who, still | clip }
      if (c.still) showPic({ still: c.still });
      setOver(true);
      const r = DV['dec' + D.n + '_' + pick + '_r'];
      btns.insertAdjacentHTML('beforebegin', bubble(c.who, r)); const rb = btns.previousElementSibling; rb.classList.add('speaking'); K.live(NAMES[c.who] + ': ' + r);
      await play([c.who, 'dec' + D.n + '_' + pick + '_r', r], c.clip); rb.classList.remove('speaking');
      const good = pick === D.right, f = DV['dec' + D.n + '_' + pick + '_f'];
      btns.insertAdjacentHTML('beforebegin', `<p class="mfb ${good ? 'ok' : 'no'}" id="mcFb"><i aria-hidden="true">${good ? '✓' : '!'}</i><span><span class="sr">${esc(NAMES.carmen)}: </span>${esc(f)}</span></p>`);
      K.live(f); setOver(true);
      V.say('dec' + D.n + '_' + pick + '_f', { text: f });
    }
    btns.innerHTML = `<button class="gbtn" type="button" id="mcGo">${esc(DO.nextBtn)}</button>`;
    const go = n.querySelector('#mcGo'); K.focusIn(go);
    await once(go, 'click'); V.stop(); n.close(false); setOver(null);
    if (o.dec && o.dec.n === 3) {
      setTask({lab:labOf(4, DO.chips[3]),text:''});
      K.focusCard($('#dLab'));
    }
    return pick;
  }

  /* ---------- the arrivals ---------- */
  const wait = (fn) => new Promise((r) => { const t = setInterval(() => { if (fn()) { clearInterval(t); r(); } }, 60); });
  function arrival(n, phase, upto) { run.at = n; K.setPhase(phase, upto); hintOff(); }
  const labOf = (n, name) => (n ? DO.arrivalOf.replace('{n}', n) + ' · ' + name : DO.bankRun);
  function focusTask() { K.focusCard($('#dTask')); }
  /* waits for the arrival's qualifying event (or the learner's "I'm done with this one"); returns when they continue */
  let waiter = null, movedOn = false, corrected = false;
  ['saved', 'noted', 'slipped', 'deleted', 'moved'].forEach((ev) => A.on(ev, (x) => { if (waiter) waiter(ev, x); }));
  /* resolves with the time on the task (from when it was put to the learner to Continue). The lines under the task always
     describe the record as it stands now: every later save, note, slip or deletion redraws them. Grade on save, or when leaving an unfinished task. */
  function workUntilDone(o) {
    return new Promise((resolve) => {
      let saved = false; const t0 = performance.now(); if (!run.t0) run.t0 = t0;
      function grade() {
        if (o.grade) o.grade(performance.now()-t0);
      }
      const finish = () => {
        if (!saved) grade();
        movedOn = !!task.warning;
        corrected = !!task.corrected;
        if (A.cfg.reviseSlip) { A.cfg.reviseSlip = false; A.render(); }
        task.btn = null; waiter = null; hintOff(); hintFn = null; resolve(performance.now() - t0);
      };
      waiter = (ev, x) => {
        const first = !saved;
        if (first && !o.qualifies(ev, x)) return;
        if (first) {
          saved = true; hintOff(); grade();
          cancelAnimationFrame($('#dPts').frame);
          $('#dPts').textContent = run.score;
        }
        const msgs = o.msgs(), warning = msgs.some(m => m[0] !== 'ok');
        if (run.at === 6 && !!A.cfg.reviseSlip !== warning) {
          A.cfg.reviseSlip = warning;
          A.render();
        }
        if (!warning) {
          if (!first) msgs[0][1] = DO.corrected;
          K.correct();
        }
        drawMeter();
        setTask({ lab: task.lab, text: task.text, msgs, warning, corrected: !first && !warning,
          btn: 'next', hint: false, hintFor: o.hintFor, onDone: finish });
        K.live(msgs.map(m=>m[1]).join(' ') + (warning ? ' ' + DO.correction : ''));
      };
      setTask({ lab: o.lab, text: o.text, msgs: [], btn: o.btnNow === false ? null : 'done', hint: !!o.hint, hintFor: o.hintFor, onDone: finish });
      hintFn = o.hint || null;
      focusTask();
      if (!o.silent) V.say(o.line, { text: o.text });
    });
  }
  A.on('saved', (x, isNew) => { if (!isNew && !run.done) run.edited[x.rid] = true; if (!run.firstSave) { run.firstSave = true; drawMeter(); } });

  /* Lena calls the moment the learner reaches the amount on Alder Court's form (or tries to save it without one) */
  let lenaGo = null;
  const lenaNow = () => run.at === 1 && !run.lena && A.st.dlg === 'dep' && !!A.st.f && A.st.f.deal === '2614';
  A.on('focus', (k) => { if (k === 'amount' && lenaNow() && lenaGo) lenaGo(); });
  A.on('act', (act) => { if (act === 'save' && lenaNow() && lenaGo) { lenaGo(); return false; } return true; });
  const a1 = async () => {
    arrival(1, 0); A.setClock('9:05 AM'); run.arrived.a1 = true; K.tray.set(IT.wire231);
    await timeCard(DO.time1, { lab: DO.arrivalOf.replace('{n}', 1) });
    await moment({ lab: labOf(1, DO.chips[0]) + ' · ' + DO.time1[0], pic: { doc: IT.wire231 }, lines: [['carmen', 'd1_t', DV.d1_t]] });
    const lenaP = new Promise((r) => { lenaGo = r; });
    const p = workUntilDone({ lab: labOf(1, DO.chips[0]), text: DV.d1_t, line: 'd1_t', silent: true, hintFor: 0, btnNow: false,
      hint: () => depPath('2614', { holder: 'ours', amount: 15000, notify: true, date: TODAY, method: 'wire' }),
      qualifies: (ev, x) => ev === 'saved' && x.deal === '2614', msgs: msgs1, grade: grade });
    await lenaP; run.lena = true; hintOff();
    await moment({ lab: labOf(1, DO.chips[0]), pic: { still: 'd_lena', ini: 'LO' }, lines: [['lena', 'd1_lena', DV.d1_lena]],
      dec: { n: 1, q: 'dec1_q', right: 'B', after: (k) => ({ who: 'lena', still: k === 'B' ? 'c_lena_good' : 'c_lena_poor' }) } });
    const amt = A.el('amount'); if (amt) amt.focus({ preventScroll: true });
    if (task.btn !== 'next') { task.text = DV.d1_t2; task.btn = 'done'; drawNext(); V.say('d1_t2', { text: DV.d1_t2 }); if (!amt) focusTask(); }
    await p;
    function grade(ms) {
      const s = A.state(), d = s.deposits.filter((x) => x.deal === '2614' && !x.pre);
      addPoints(0, pts(inOf(s, '2614') === C(15000) && !outOf(s, '2614') && d.every((x) => x.holder === 'ours'), 0), ms);
      addPoints(1, run.dec[1] === 'B' ? 10 : 0, run.decMs[1]);
      addPoints(2, pts(d.some((x) => x.notify), 2), ms);
    }
  };
  function msgs1() {
    const s = A.state(), d = s.deposits.filter((x) => x.deal === '2614' && !x.pre), l = ledgerOf(s, '2614'), m = [];
    if (d.some((x) => x.holder !== 'ours')) m.push(['slip', DO.slip1Holder]);
    if (C(l) !== C(15000)) m.push(['slip', DO.slip1Amount]);
    else if (!d.some((x) => x.notify)) m.push(['slip', DO.slip1Notify]);
    if (!m.length) m.push(['ok', DO.arrivalDone]);
    return m;
  }

  const a2 = async () => {
    arrival(2, 1); A.setClock('10:20 AM'); run.arrived.a2 = true; K.tray.set(IT.chq117);
    await timeCard(DO.time2, { lab: DO.arrivalOf.replace('{n}', 2) });
    await moment({ lab: labOf(2, DO.chips[1]) + ' · ' + DO.time2[0], pic: { still: 'd_marcus1', ini: 'MB' }, lines: [['marcus', 'd2_marcus', DV.d2_marcus, 'marcus_d2']],
      dec: { n: 2, q: 'dec2_q', right: 'A', onPick: (k) => { if (k === 'A') K.tray.set(null); },
        after: (k) => (k === 'A' ? { who: 'marcus', clip: 'marcus_d2_good' } : { who: 'marcus', still: 'c_marcus1_poor' }) } });
    await workUntilDone({ lab: labOf(2, DO.chips[1]), text: DV.d2_t, line: 'd2_t', hintFor: 4,
      hint: () => { const p = inDeal('2615'); if (p) return p; if (A.st.dlg !== 'note') return 'addnote'; return A.st.f.text.trim() ? (A.st.f.out ? 'notesave' : 'noteout') : 'notetext'; },
      qualifies: (ev, x) => (ev === 'noted' || ev === 'saved') && x.deal === '2615', msgs: msgs2, grade: grade });
    function grade(ms) {
      /* check 5 needs the note and its "Deposit outstanding" tick */
      const s = A.state(), rec = s.deposits.some((x) => x.deal === '2615' && !x.pre), note = (s.notes['2615'] || []).some((x) => x.out);
      addPoints(3, run.dec[2] === 'A' && !rec ? 10 : 0, run.decMs[2]);
      addPoints(4, pts(note && !rec, 4), ms);
    }
  };
  function msgs2() {
    const s = A.state(), m = [], d = s.deposits.filter((x) => x.deal === '2615' && !x.pre), ns = s.notes['2615'] || [];
    if (d.length) m.push(['slip', DO.slip2Recorded.replace('{x}', money(d.reduce((a, x) => a + C(x.amount), 0) / 100))]);
    if (!ns.length) m.push(['slip', DO.slip2NoNote]);
    else if (!ns.some((x) => x.out)) m.push(['slip', DO.slip2NoTick]);
    if (!m.length) m.push(['ok', DO.arrivalDone]);
    return m;
  }

  const a3 = async () => {
    arrival(3, 2); A.setClock('11:40 AM'); K.tray.set(IT.sr5530);
    await timeCard(DO.time3, { lab: DO.arrivalOf.replace('{n}', 3) });
    await moment({ lab: labOf(3, DO.chips[2]) + ' · ' + DO.time3[0], pic: { doc: IT.sr5530 }, lines: [['carmen', 'd3_t', DV.d3_t]] });
    await workUntilDone({ lab: labOf(3, DO.chips[2]), text: DV.d3_t, line: 'd3_t', silent: true, hintFor: 6,
      hint: () => depPath('2616', { holder: 'brokerage', amount: 30000, date: '2026-12-11' }),
      qualifies: (ev, x) => ev === 'saved' && x.deal === '2616', msgs: msgs3, grade: grade });
    function grade(ms) {
      /* the holder's name, trimmed and in any case, is Stonebridge Realty (or Stonebridge) */
      const d = A.state().deposits.filter((x) => x.deal === '2616');
      addPoints(6, pts(d.length > 0 && d.every((x) => x.holder === 'brokerage' && isStone(x.hname)) && d.reduce((a, x) => a + C(x.amount), 0) === C(30000), 6), ms);
    }
  };
  function msgs3() {
    const d = A.state().deposits.filter((x) => x.deal === '2616'), m = [], ours = d.filter((x) => x.holder === 'ours');
    if (!d.length) m.push(['slip', DV.d3_t]);
    else if (ours.length) m.push(['slip', DO.slip3Ours.replace('{x}', money(ours.reduce((a, x) => a + C(x.amount), 0) / 100))]);
    else if (d.some((x) => x.holder !== 'brokerage' || !isStone(x.hname))) m.push(['slip', DO.slip3Name]);
    if (d.length && !ours.length && d.reduce((a,x)=>a+C(x.amount),0)!==C(30000))
      m.push(['slip', 'Amount received · ' + money(30000)]);
    if (d.some((x) => x.date !== '2026-12-11')) m.push(['slip', DO.slip3Date]);
    if (!m.length) m.push(['ok', DO.arrivalDone]);
    return m;
  }

  const a4 = async () => {
    arrival(4, 3); A.setClock('1:15 PM'); K.tray.set(null);
    await timeCard(DO.time4, { lab: DO.arrivalOf.replace('{n}', 4) });
    await moment({ lab: labOf(4, DO.chips[3]) + ' · ' + DO.time4[0], pic: { still: 'd_marcus2', ini: 'MB' }, lines: [['marcus', 'd3_marcus', DV.d3_marcus, 'marcus_d3']],
      dec: { n: 3, q: 'dec3_q', right: 'C',
        onPick: (k) => { if (k === 'A') A.addMove({ deal: '2611', amount: 5000, kind: 'general', label: 'Moved to general account' }); if (k === 'B') A.addMove({ deal: '2611', amount: 5000, kind: 'out', label: 'Commission advance, Marcus Bell' }); },
        after: (k) => (k === 'C' ? { who: 'marcus', clip: 'marcus_d3_good' } : { who: 'marcus', still: 'c_marcus2_poor' }) } });
    addPoints(7, run.dec[3] === 'C' ? 10 : 0, run.decMs[3]);
  };

  const rep = async () => {
    if (run.dec[2] !== 'A') return;
    arrival(5, 1, 4); A.setClock('2:10 PM'); run.arrived.rep = true; K.tray.set(IT.chq118);     // the part is Quarry Road again
    await timeCard(DO.time2b, { lab: DO.chips[1] });
    await moment({ lab: DO.chips[1] + ' · ' + DO.time2b[0], pic: { still: 'c_marcus1_good', ini: 'MB' }, lines: [['marcus', 'd2b_marcus', DV.d2b_marcus]] });
    run.repMs = await workUntilDone({ lab: DO.chips[1] + ' · ' + DO.time2b[0], text: DV.d2b_t, line: 'd2b_t', hintFor: 5,
      hint: () => depPath('2615', { holder: 'ours', amount: 12000, date: TODAY, method: 'cheque', chq: '000118' }),
      qualifies: (ev, x) => ev === 'saved' && x.deal === '2615', msgs: msgsRep, grade(ms) { run.repMs = ms; score6(); } });
  };
  function msgsRep() {
    const d = A.state().deposits.filter((x) => x.deal === '2615' && !x.pre), m = [], tot = d.reduce((a, x) => a + C(x.amount), 0);
    if (d.some((x) => x.holder !== 'ours')) m.push(['slip', DO.slipRepHolder]);
    if (tot !== C(12000)) m.push(['slip', DO.slipRepAmount.replace('{x}', money(tot / 100))]);
    if (d.some((x) => x.method !== 'cheque' || x.chq !== '000118')) m.push(['slip', DO.slipRepChq]);
    if (!m.length) m.push(['ok', DO.arrivalDone]);
    return m;
  }
  function score6() {
    const d = A.state().deposits.filter((x) => x.deal === '2615' && !x.pre);
    addPoints(5, pts(run.dec[2] === 'A' && run.arrived.rep && d.length === 1 && d[0].holder === 'ours' && C(d[0].amount) === C(12000) && d[0].method === 'cheque' && d[0].chq === '000118', 5),
      run.arrived.rep ? run.repMs : null);                            // never reached when the cheque wasn't sent back
  }

  /* the receipted cheques in the safe, which all go to the bank today: Friday's Birchmount cheque, and the Quarry replacement
     when it came back and was recorded */
  const repRec = (s) => s.deposits.find((x) => x.deal === '2615' && !x.pre && x.holder === 'ours' && x.method === 'cheque');
  function bankWant(s) {
    const w = ['R-1048'], r = repRec(s);
    if (run.dec[2] === 'A' && run.arrived.rep && r) w.push(r.rid);
    return w;
  }
  const bank = async () => {
    score6();
    arrival(6, 4); A.setClock('2:40 PM'); K.tray.set(null);
    await timeCard(DO.time5, { lab: DO.bankRun });
    await workUntilDone({ lab: DO.bankRun + ' · ' + DO.time5[0], text: DV.d5_t, line: 'd5_t', hintFor: 8,
      hint: () => { const s = A.st; if (s.dlg && s.dlg !== 'slip' && s.dlg !== 'help') return s.dlg === 'dep' ? 'cancel' : 'notecancel';
        if (s.dlg !== 'slip') return s.view !== 'bank' ? 'nav:bank' : 'newslip';
        const want = bankWant(A.state()), it = s.f.items; const miss = want.find((r) => !it[r]); if (miss) return 'slipitem:' + miss;
        const extra = Object.keys(it).find((r) => it[r] && !want.includes(r)); if (extra) return 'slipitem:' + extra;
        return s.f.date !== TODAY ? 'slipdate' : 'slipsave'; },
      qualifies: (ev) => ev === 'slipped', msgs: msgs5, grade: grade });
    function grade(ms) {
      /* check 9: one slip, dated today, holding exactly the receipted cheques in the safe. If the replacement came back and was
         never recorded, its cheque is still in the safe with no receipt, so the slip can't earn full points. */
      const s = A.state(), want = bankWant(s), mine = s.slips.filter((x) => !x.pre);
      const exact = mine.length === 1 && mine[0].date === TODAY && mine[0].items.length === want.length && want.every((r) => mine[0].items.includes(r));
      let p9 = pts(exact, 8); if (run.dec[2] === 'A' && run.arrived.rep && !repRec(s)) p9 = Math.min(p9, 5);
      addPoints(8, p9, ms);
      /* check 10: every receipt added or edited on Monday carries the day its money arrived */
      const DATE = { '2614': TODAY, '2615': TODAY, '2616': '2026-12-11', '2611': '2026-12-11', '2609': '2026-12-03', '2618': '2026-12-10' };
      const touched = s.deposits.filter((x) => !x.pre || run.edited[x.rid]);
      addPoints(9, touched.length && touched.every((x) => DATE[x.deal] && x.date === DATE[x.deal]) ? 10 : 0, performance.now() - run.t0);
    }
  };
  function msgs5() {
    const s = A.state(), m = [], mine = s.slips.filter((x) => !x.pre), want = bankWant(s), r = repRec(s);
    const onToday = (rid) => mine.some((x) => x.date === TODAY && x.items.includes(rid));
    if (!onToday('R-1048')) m.push(['slip', DO.slip5Missed]);
    if (r && want.includes(r.rid) && !onToday(r.rid)) m.push(['slip', DO.slip5MissedRep]);
    if (mine.some((x) => x.items.some((i) => !want.includes(i)))) m.push(['slip', DO.slip5Extra]);
    if (mine.some((x) => x.date !== TODAY)) m.push(['slip', DO.slip5Date]);
    else if (mine.length > 1) m.push(['slip', DO.slip5Two]);
    if (!m.length) m.push(['ok', DO.arrivalDone]);
    return m;
  }

  const ARR = [a1, a2, a3, a4, rep, bank];
  async function day(from) {
    for (let n = from; n < ARR.length; n++) {
      snaps[n] = { app: A.snapshot(), run: JSON.parse(JSON.stringify(run)), tray: K.tray.item };
      movedOn = corrected = false;
      await ARR[n]();
      if (n < 4 || movedOn || corrected) {
        const name = n === 5 ? DO.bankRun : NAMEDEAL[['2614','2615','2616','2611','2615'][n]];
        await K.part(Math.min(n,4), name, null, meterNow().off !== 0, movedOn);
      }
    }
    K.isolate(false); run.done = true; outcome();
  }

  /* ---------- Tuesday, 9:00 AM ---------- */
  /* one row per deal that has trust money or Monday activity, so the rows add up to "All trust money": the opening balance
     (Osprey Lane), the four arrivals, then any other deal the learner put money on. A finding is something Helen has to follow up
     on a row whose money matches. */
  const NUMW = ['one thing', 'two things', 'three things', 'four things', 'five things', 'six things'];
  function rows() {
    const s = A.state(), R = [];
    const mk = (id, arr) => { const inn = inOf(s, id), tin = C(truthOf(id)), out = outOf(s, id);
      return { id, arr, inn: inn / 100, led: (inn - out) / 100, tru: tin / 100, off: (Math.abs(inn - tin) + out) / 100, inOff: inn !== tin, why: [], finds: 0 }; };
    const inWhy = (r) => AF.r_in.replace('{a}', money(r.inn)).replace('{b}', money(r.tru));
    const find = (r, t) => { r.why.push(t); r.finds++; };
    const onSlip = (rid) => s.slips.some((x) => !x.pre && x.items.includes(rid));   /* r_safe_late says no slip lists it, so it is only used when none does */
    const held = (id) => s.deposits.some((x) => x.deal === id && x.holder !== 'ours' && (id !== '2616' || (x.holder === 'brokerage' && isStone(x.hname))));
    const o = mk('2609', null); o.why.push(o.inOff ? inWhy(o) : AF.opening); R.push(o);
    const al = mk('2614', 0); { const d = s.deposits.filter((x) => x.deal === '2614' && !x.pre);
      if (al.inn === 25000 && al.tru === 15000) al.why.push(OC.r_alder_over); else if (!al.inn && al.tru) al.why.push(OC.r_alder_none);
      else if (al.inOff) al.why.push(inWhy(al));
      else if (!d.some((x) => x.notify)) find(al, OC.r_alder_flag); }
    R.push(al);
    const q = mk('2615', 1); { const d2 = run.dec[2], r = repRec(s);
      if (d2 === 'B') { if (!q.inOff) find(q, OC.r_quarry_endorsed); else if (!q.inn) q.why.push(AF.r_quarry_unrecorded); else q.why.push(inWhy(q)); }
      else if (q.inOff) { if (d2 === 'A' && !q.inn) q.why.push(AF.r_quarry_missing); else if (q.inn === 12000 && !q.tru) q.why.push(OC.r_quarry_nocheque); else q.why.push(inWhy(q)); }
      if (!q.off && d2 === 'A' && r && !onSlip(r.rid)) find(q, OC.r_safe_late); }
    R.push(q);
    const l = mk('2616', 2); if (l.inn === 30000) l.why.push(OC.r_larch_ours); else if (l.inOff) l.why.push(inWhy(l));
    if (!l.off && !held('2616')) find(l, OC.r_held_unknown);
    R.push(l);
    const b = mk('2611', 3); {
      s.moves.filter((m) => m.deal === '2611').forEach((m) => b.why.push(m.kind === 'general' ? OC.r_birch_general : OC.r_birch_paid));
      if (b.inOff) b.why.push(inWhy(b));
      if (!onSlip('R-1048')) { if (b.off) b.why.push(OC.r_safe_late); else find(b, OC.r_safe_late); } }
    R.push(b);
    /* any other deal with money or a change on it */
    A.DEALS.forEach((d) => { if (R.some((r) => r.id === d.id)) return;
      if (!s.deposits.some((x) => x.deal === d.id && (!x.pre || run.edited[x.rid])) && !inOf(s, d.id) && !outOf(s, d.id)) return;
      const r = mk(d.id, null); if (r.inOff) r.why.push(inWhy(r)); if (outOf(s, d.id)) r.why.push(AF.r_out.replace('{x}', money(outOf(s, d.id) / 100)));
      if (!r.off && A.D[d.id].heldBy && !held(d.id)) find(r, OC.r_held_unknown);
      R.push(r); });
    R.forEach((r) => { r.finding = !r.off && r.finds > 0; });
    return R;
  }
  function result() {
    const v = meterNow(), matches = v.off === 0, passed = run.score >= 80 && matches, rs = rows();
    const findings = rs.reduce((a, r) => a + (r.finding ? r.finds : 0), 0);
    return { v, matches, passed, rows: rs, findings, badges: badgesNow() };
  }
  function checksOut() { return DO.checks.map((c, j) => ({ n: j + 1, label: c, result: run.checks[j] === 10 ? 'ok' : run.checks[j] === 5 ? 'hint' : 'miss', points: run.checks[j] || 0, ms: run.ms[j] })); }
  function outcome() {
    hintOff(); A.closeDialog(); run.fixing = false;
    const r = result();
    K.complete(r.passed, () => showResult(r));
  }
  function showResult(r) {
    const b = r.badges;
    drawMeter(true); drawBadges(true);
    const chip = (row) => (row.off ? `<span class="cp bad">${A.IC.warn}<span>${esc(AF.off.replace('{x}', money(row.off)))}</span></span>` : row.finding ? `<span class="cp due">${A.IC.warn}<span>${esc(AF.finding)}</span></span>` : `<span class="cp ok">${A.IC.check}<span>${esc(AF.matches)}</span></span>`);
    const resCls = r.passed ? 'ok' : run.score >= 80 ? 'mid' : 'no';
    const resTxt = r.passed ? (r.findings ? OC.passedFindings.replace('{n}', NUMW[r.findings - 1] || r.findings + ' things') : OC.passed) : run.score >= 80 ? OC.scoreOnly : OC.neither;
    /* Helen: her good clip when nothing needs following up, her still with the mixed line when the money matches but there are findings */
    const hmode = !r.matches ? 'poor' : r.findings ? 'mixed' : 'good', htxt = OC['e_helen_' + hmode];
    const n = K.el('after', `<div class="ah"><div class="ahl"><h2 id="afT" tabindex="-1">${esc(OC.title[0])}</h2><p class="ahs">${esc(OC.title[1])}</p>
        <p class="res ${resCls}" role="status">${r.passed ? A.IC.check : A.IC.warn}<span>${esc(resTxt)}</span></p>
        <p class="stats">${esc(ledgerLine(r.v.off))} <span class="score-total">· ${esc(DO.scoreLabel)} <b aria-hidden="true">0</b><span class="sr">${run.score}</span></span></p>
      <div class="abtns">${r.matches ? '' : `<button class="${run.score >= 80 ? 'gbtn' : 'lnk'}" type="button" id="afFix">${esc(AF.fix)}</button>`}
        <button class="${run.score < 80 || r.passed && !K.EMBED ? 'gbtn' : 'lnk'}" type="button" id="afAgain">${esc(AF.again)}</button>
        ${r.passed || r.matches ? K.backBtn(r.passed).replace('go alt', r.passed ? 'gbtn' : 'lnk') : ''}</div>
        <h3 class="dh2" id="afChkH">${esc(DO.checksTitle)}</h3><ol class="checks achecks" aria-labelledby="afChkH">${checksHtml()}</ol></div>
      <figure class="helen"><div class="hpic" id="afPic"></div><figcaption class="hsay"><b>${esc(AF.helenSays)}</b>${esc(htxt)}</figcaption></figure></div>
      <table class="otab"><caption class="sr">${esc(OC.title[1])}</caption><thead><tr><th scope="col">${esc(AF.table[0])}</th><th scope="col" class="n">${esc(AF.table[1])}</th><th scope="col" class="n">${esc(AF.table[2])}</th><th scope="col">${esc(AF.table[3])}</th></tr></thead><tbody>
      ${r.rows.map((row) => `<tr><th scope="row">${esc(NAMEDEAL[row.id])}</th><td class="n" data-l="${esc(AF.table[1])}">${money(row.led)}</td><td class="n" data-l="${esc(AF.table[2])}">${money(row.tru)}</td>
        <td><div class="rl">${chip(row)}<span class="whys">${(row.why.length ? row.why : [OC.matched]).map((w) => `<span class="why">${esc(w)}</span>`).join('')}</span>${row.arr == null ? '' : `<button class="lnk sm" type="button" data-replay="${row.arr}">${K.IC.replay}${esc(AF.replay)}<span class="sr">: ${esc(NAMEDEAL[row.id])}</span></button>`}</div></td></tr>`).join('')}
      <tr class="tot"><th scope="row">${esc(AF.total)}</th><td class="n" data-l="${esc(AF.table[1])}">${money(r.v.led)}</td><td class="n" data-l="${esc(AF.table[2])}">${money(r.v.tru)}</td><td>${r.matches ? `<span class="cp ok">${A.IC.check}<span>${esc(AF.matches)}</span></span>` : `<span class="cp bad">${A.IC.warn}<span>${esc(AF.off.replace('{x}', money(r.v.off)))}</span></span>`}</td></tr></tbody></table>
      <p class="fine rnote">${esc(AF.replayNote)}</p>
      <h3 class="dh2">${esc(AF.badgesTitle)}</h3><ul class="abadges">${DO.badges.map((t, j) => `<li class="${b[j] ? 'on' : ''}"><span class="medal${b[j] ? ' on pop' : ''}">${MEDAL}${b[j] ? '' : LOCK}</span><span>${esc(t)}<span class="sr">: ${b[j] ? AF.earned : AF.locked}</span></span></li>`).join('')}</ul>
      <p class="fine">${esc(AF.passRule)}</p><p class="fine">${esc(UI.disclaimer)}</p>`);
    n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-labelledby', 'afT');
    n.querySelector('.res').after(n.querySelector('.helen'));
    modal(n, '#afT'); K.wireBack(n);
    K.count(n.querySelector('.stats b'),run.score);
    if (!K.RM.matches && !K.FAST) n.querySelectorAll('.achecks li').forEach((item,i)=>{
      item.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
        {duration:175,delay:150*i,fill:'backwards',easing:'ease-out'});
    });
    const primary = n.querySelector('.abtns .gbtn');
    if (primary) primary.parentElement.prepend(primary);
    const hp = n.querySelector('#afPic');
    if (hmode === 'mixed') { hp.innerHTML = K.photo('helen', { ini: 'HO', cls: 'push' }); V.say('e_helen_mixed', { text: htxt }); }
    else K.clip(hp, hmode === 'good' ? 'helen_good' : 'helen_poor', { ini: 'HO' });
    n.querySelectorAll('[data-replay]').forEach((x) => { x.onclick = () => { V.stop(); n.close(false); K.report({done:false}); replay(+x.dataset.replay); }; });
    const fx = n.querySelector('#afFix'); if (fx) fx.onclick = () => { V.stop(); n.close(false); fixIt(); };
    n.querySelector('#afAgain').onclick = () => { V.stop(); location.reload(); };
    K.report({ mode: 'do', done: true, attempt, score: run.score, passed: r.passed, matches: r.matches, findings: r.findings, checks: checksOut(), badges: DO.badges.filter((t, j) => b[j]) });
    window.__outcome = { attempt, score: run.score, passed: r.passed, matches: r.matches, off: r.v.off, ledger: r.v.led, truth: r.v.tru, findings: r.findings, banner: resTxt, helen: hmode,
      rows: r.rows.map((x) => ({ deal: x.id, ledger: x.led, truth: x.tru, off: x.off, finding: x.finding, why: x.why })), badges: b, checks: run.checks.slice(), ms: run.ms.slice() };
  }
  /* a replay starts the day again from that arrival (the line under the table says so); its result is the next attempt */
  function replay(n) {
    const sn = snaps[n];
    if (!sn) { A.reset({scn:'mon'}); run = fresh(); drawChecks(); day(n); return; }
    snaps.length = n + 1;
    attempt++;
    A.restore(sn.app); run = JSON.parse(JSON.stringify(sn.run)); K.tray.set(sn.tray);
    drawChecks(); drawBadges(false); drawMeter();
    day(n);
  }
  function fixIt() {
    attempt++;
    run.fixing = true; K.tray.set(null); drawMeter(true);
    setTask({ lab: OC.title[0], text: OC.fixit, msgs: [], btn: 'back', hint: false, onDone: () => outcome() });
    focusTask(); K.live(OC.fixit);
  }

  /* ---------- start ---------- */
  function start() {
    const ov = K.overlay(`<h2 id="ovT" tabindex="-1">${esc(DO.title)}</h2><p>Carmen is away today. Four things will reach your desk, and each one has a catch. To pass, you need 80 or more, and the trust ledger has to match the bank.</p>
      <p class="say">${esc(DV.d_intro)}</p>
      <div class="btns"><button class="go" type="button" id="ovStart" >${esc(UI.start)}</button></div>
      <p class="fine">${esc(UI.disclaimer)}</p>`, { cls: 'start', focus: '#ovStart' });
    $('#ovStart').onclick = async () => {
      K.report({ mode: 'do', started: true });
      await K.greeting(ov,'d_intro',DV.d_intro);
      day(0);
    };
  }

  /* ---------- QA (?qa=1): QA.autoplay('do') plays the day perfectly; QA.autoplay('do', { slips: true }) makes the planned mistakes.
     Variants for the scoring tests (each on top of the perfect day): { dec3: 'B', wire: 5000 } takes the advance and invents a
     Birchmount wire; { split: true } records Alder's wire as $0.15 + $14,999.72 + $0.13; { skipRep: true } leaves the
     replacement cheque unrecorded; { skipLarch: true } leaves Larch Street unrecorded. ---------- */
  K.qa({
    state: () => A.state(), run: () => JSON.parse(JSON.stringify(run)), meter: () => { const v = meterNow(); return { ledger: v.led, truth: v.tru, off: v.off }; },
    async autoplay(mode, opt) {
      opt = opt || {};
      const Q = window.QA, W = (fn, what, ms) => Q.until(fn, ms || 30000, what), slips = !!opt.slips;
      const tc = async (h) => { await W(() => $('#tcGo'), 'a time card'); if (h) await Q.pause(h); await Q.click('#tcGo'); };
      const mc = async (dec, h) => { await W(() => $('.mc'), 'a moment'); if (dec) { await W(() => $('[data-dec="' + dec + '"]'), 'the decision', 30000); if (h) await Q.pause(h); await Q.click('[data-dec="' + dec + '"]'); }
        await W(() => $('#mcGo'), 'Continue on the moment', 40000); if (h) await Q.pause(h + 'fb'); await Q.click('#mcGo'); await W(() => !$('.mc'), 'the moment to close'); };
      const open = async (id, name) => { if (A.st.view !== 'deals') await Q.click(A.sel('nav:deals')); await Q.type('#dSearch', name); await Q.click(A.sel('deal:' + id)); await Q.click(A.sel('tab:deposits')); };
      const next = async (h) => { await W(() => $('#dDone') && task.btn === 'next', 'the arrival to be done'); if (h) await Q.pause(h); await Q.click('#dDone'); };
      const dep = async (o) => {
        await Q.click(A.sel('adddep')); await Q.click(A.sel('holder:' + o.holder)); if (o.hname) await Q.type(A.sel('hname'), o.hname);
        await Q.type(A.sel('amount'), String(o.amount)); if (o.lena) { await mc(o.lena, 'dec1'); }
        if (o.lena) await Q.type(A.sel('amount'), String(o.amount2));
        if (o.notify && A.el('notify')) await Q.click(A.sel('notify'));
        if (o.date) await Q.type(A.sel('date'), o.date);
        await Q.pick(A.sel('from'), 'buyers'); await Q.pick(A.sel('method'), o.method);
        if (o.method === 'cheque') { await Q.type(A.sel('chq'), o.chq); await Q.pick(A.sel('payable'), 'trust'); }
        if (o.h) await Q.pause(o.h); await Q.click(A.sel('save')); await W(() => A.st.dlg === null, 'the deposit to save');
      };
      await Q.pause('start'); await Q.click('#ovStart');
      // 9:05 Alder Court
      // Seed two receipts before the task. A correct first save locks the desk.
      if (opt.split) {
        await W(() => $('#tcGo'), 'first time card');
        A.exec('deal:2614');
        for (const amount of ['14,999.72','0.13']) {
          A.exec('adddep');
          Object.assign(A.st.f,{holder:'ours', amount, from:'buyers', notify:true, method:'wire'});
          A.exec('save',{quiet:true});
        }
        A.exec('nav:deals');
      }
      await tc('time1'); await mc(null, 'wire'); await Q.pause('a1wait');
      await open('2614', 'Alder');
      if (opt.split) await dep({ holder: 'ours', amount: '0.15', lena: 'B', amount2: '0.15', notify: true, method: 'wire' });
      else await dep(slips ? { holder: 'ours', amount: 25000, lena: 'C', amount2: 25000, method: 'wire' } : { holder: 'ours', amount: 15000, lena: 'B', amount2: 15000, notify: true, method: 'wire', h: 'a1form' });
      await next('a1saved');
      // 10:20 Quarry Road
      await tc('time2'); await mc(slips ? 'B' : 'A', 'dec2');
      await Q.pause('a2wait'); await open('2615', 'Quarry');
      if (slips) await dep({ holder: 'ours', amount: 12000, method: 'cheque', chq: '000117' });
      else { await Q.click(A.sel('addnote')); await Q.click(A.sel('noteout')); await Q.click(A.sel('notesave')); await W(() => A.st.dlg === null, 'the note to save'); }
      await next('a2saved');
      // 11:40 Larch Street
      await tc('time3'); await W(() => $('.mc'), 'a moment'); await Q.pause('a3moment'); await mc(null,'email'); await Q.pause('a3wait');
      if (opt.skipLarch) await Q.click('#dDone');
      else {
        await open('2616', 'Larch');
        await dep(slips ? { holder: 'ours', amount: 30000, date: '2026-12-11', method: 'wire' } : { holder: 'brokerage', hname: 'Stonebridge Realty', amount: 30000, date: '2026-12-11', method: 'wire' });
        await next('a3saved');
      }
      // 1:15 Birchmount
      await tc('time4'); await mc(slips ? 'B' : (opt.dec3 || 'C'), 'dec3');
      // 2:10 the replacement (only when the cheque went back)
      if (!slips) { await tc('timeRep'); await mc(null,'replacement'); await Q.pause('repwait'); if (opt.skipRep) await Q.click('#dDone'); else { await open('2615', 'Quarry'); await dep({ holder: 'ours', amount: 12000, method: 'cheque', chq: '000118' }); await next('repsaved'); } }
      // 2:40 the bank run
      await tc('timeBank'); await Q.pause('bankwait');
      if (opt.wire) { await open('2611', 'Birchmount'); await dep({ holder: 'ours', amount: opt.wire, method: 'wire' }); }
      await Q.click(A.sel('nav:bank')); await Q.click(A.sel('newslip'));
      const list = A.state().deposits.filter((x) => x.holder === 'ours' && x.method === 'cheque' && !A.state().slips.some((s) => s.items.includes(x.rid)));
      for (const x of list) await Q.click(A.sel('slipitem:' + x.rid));
      await Q.type(A.sel('slipdate'), TODAY); await Q.pause('bank'); await Q.click(A.sel('slipsave'));
      await next('banked');
      await W(() => window.__outcome && $('.after'), 'Tuesday', 20000); await Q.pause('tuesday');
      return window.__outcome;
    }
  });

  start();
})();
