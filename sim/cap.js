/* Capture mode (?mode=cap&state=<name>[&rel=12.3|12.4]): the app alone, at 1920 x 1080 (1371.43 x 771.43 CSS px at 1.4x),
   no motion, no caret, no toasts, no focus ring. tools/capture.py loads it once and calls CAP.set(name) for each state, then
   CAP.rects() for the boxes of every data-t control (and data-k region) in 1920 x 1080 pixels.
   States on deal 2611 (Friday): the video's walkthrough. States on deal 2618 (Thursday): the 12.3 and 12.4 update. */
(function () {
  'use strict';
  const K = window.Kit, A = window.App;
  if (!K || !A || K.MODE !== 'cap') return;
  document.body.classList.add('cap');
  const app = document.querySelector('#app'), cap = document.createElement('div');
  cap.id = 'cap'; cap.appendChild(app); document.body.appendChild(cap);
  A.cfg.cap = true; A.cfg.noFocus = true;
  A.mount(app);
  const X = (a, o) => A.exec(a, Object.assign({ quiet: true }, o || {}));
  const fri = (o) => A.reset(Object.assign({ scn: 'fri' }, o));
  const dlg11 = (rel) => { fri({ deal: '2611', tab: 'deposits', rel }); X('adddep'); };
  const holder = () => X('holder:ours');
  const amount = () => X('amount', { value: '20,000' });
  const fromM = () => { X('from', { value: 'buyers' }); X('method', { value: 'cheque' }); };
  const rest = () => { X('chq', { value: '000482' }); X('payable', { value: 'trust' }); };
  const saved = (rel) => { dlg11(rel); holder(); amount(); fromM(); rest(); X('save'); };
  const dlg18 = (rel) => { A.reset({ scn: 'upd', deal: '2618', tab: 'deposits', rel }); X('adddep'); };
  const STATES = {
    deals: { go: (r) => fri({ rel: r }) },
    deals_search: { go: (r) => { fri({ rel: r }); X('search', { value: 'Birchmount' }); } },
    deal_summary: { go: (r) => fri({ deal: '2611', tab: 'summary', rel: r }) },
    deal_deposits_empty: { go: (r) => fri({ deal: '2611', tab: 'deposits', rel: r }) },
    dlg_empty: { go: (r) => dlg11(r) },
    dlg_holder: { go: (r) => { dlg11(r); holder(); } },
    dlg_amount: { go: (r) => { dlg11(r); holder(); amount(); } },
    dlg_from: { go: (r) => { dlg11(r); holder(); amount(); fromM(); } },
    dlg_filled: { go: (r) => { dlg11(r); holder(); amount(); fromM(); rest(); } },
    deposit_saved: { go: (r) => saved(r) },
    receipt_sent: { go: (r) => { saved(r); X('sendrcpt:R-1048'); } },
    ledger: { go: (r) => { saved(r); X('sendrcpt:R-1048'); X('nav:ledger'); } },
    ledger_unbanked: { go: (r) => { saved(r); X('sendrcpt:R-1048'); X('nav:ledger'); X('ledfilter'); } },
    slip_dialog: { go: (r) => { saved(r); X('sendrcpt:R-1048'); X('nav:bank'); X('newslip'); X('slipitem:R-1048', { checked: true }); X('slipdate', { value: '2026-12-14' }); } },
    slip_saved: { go: (r) => { saved(r); X('sendrcpt:R-1048'); X('nav:bank'); X('newslip'); X('slipitem:R-1048', { checked: true }); X('slipdate', { value: '2026-12-14' }); X('slipsave'); } },
    dlg_123_empty: { rel: '12.3', go: (r) => dlg18(r) },
    dlg_123_more: { rel: '12.3', go: (r) => { dlg18(r); X('more'); } },
    dlg_124_empty: { rel: '12.4', go: (r) => dlg18(r) },
    dlg_124_other: { rel: '12.4', go: (r) => { dlg18(r); X('holder:title'); X('hname', { value: 'Clearwater Title' }); } },
    dlg_124_short: { rel: '12.4', go: (r) => { dlg18(r); X('holder:title'); X('hname', { value: 'Clearwater Title' }); X('amount', { value: '8,000' }); } },
    /* the same 12.3 screen on Birchmount, for video chapter 4 in its 12.3 version */
    ch4_123_empty: { rel: '12.3', go: (r) => dlg11(r) },
    ch4_123_more: { rel: '12.3', go: (r) => { dlg11(r); X('more'); } }
  };
  let cur = null;
  function set(name, rel) {
    const s = STATES[name]; if (!s) throw new Error('No capture state called ' + name);
    const r = rel || s.rel || '12.4';
    s.go(r); A.render();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    cur = { name, rel: r };
    return cur;
  }
  const box = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const shown = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.right > 0 && b.top < 1080 && b.left < 1920; };
  function rects() {
    const controls = {}, regions = {};
    document.querySelectorAll('#app [data-t]').forEach((e) => {
      if (!shown(e)) return; const t = e.dataset.t; const tgt = e.type === 'radio' || e.type === 'checkbox' ? (e.closest('label') || e) : e;
      controls[t] = { box: box(tgt), behind: !!e.closest('[inert]') };
    });
    document.querySelectorAll('#app [data-k]').forEach((e) => { if (shown(e)) regions[e.dataset.k] = box(e); });
    const d = document.querySelector('#app .dlg-box'); if (d) regions.dialog = box(d);
    return { state: cur && cur.name, rel: cur && cur.rel, size: [1920, 1080], controls, regions };
  }
  window.CAP = { names: Object.keys(STATES), set, rects };
  set(K.q.get('state') || 'deals', K.q.get('rel'));
})();
