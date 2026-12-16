/* Practice Back Office: an original practice design for "The Friday deposit". Harbourline Realty and every person, property,
   amount and date are made up. One window.App object that the modes (try, do, new, cap) drive and read.
     App.mount(el)               build the app inside el
     App.reset(o)                fresh state: { scn: 'fri' | 'mon' | 'upd', rel, view, deal, tab }
     App.go(view)                'deals' | 'deal' | 'ledger' | 'bank'
     App.openDeal(id)            open a deal record ('2607' to '2618')
     App.setClock('4:40 PM')     scenario time (App.setDate('2026-12-14') for the day)
     App.setRelease('12.4'|'12.3')
     App.on(event, fn)           'act' (act, info): return false to stop the default; 'did' (act); 'view'; 'dialog' (name, was);
                                 'saved' (deposit, isNew); 'deleted' (deposit); 'sent' (deposit); 'noted' (note); 'slipped' (slip);
                                 'form' (field); 'focus' (field); 'render'; 'moved'
     App.state()                 a copy of the records: { date, clock, rel, deals, deposits, ledger, slips, notes, moves }
     App.exec(act, o)            run a control's action directly (the same path a click takes); o.quiet: no toast
   Every control has a stable data-t hook: nav:deals, nav:ledger, nav:bank, nav:reports, help, search, deal:<id>, back, tab:<name>,
   adddep, addnote, depedit:<rid>, sendrcpt:<rid>, holder:ours|brokerage|title, hname, amount, notify, date, from, method, chq,
   payable, wref, more, held123, save, cancel, depdel, notetext, noteout, notesave, notecancel, ledfilter, movrev:<id>, newslip,
   slipitem:<rid>, slipdate, slipsave, slipcancel, paycomm, helpclose, help:article|jobaid|video.
   Read-only spots the modes point at use data-k (terms, depsum, deplist, ledtable, sliplist, short, block). */
(function () {
  'use strict';
  const LN = window.LINES || {}, AP = LN.APP || {}, UI = LN.UI || {};
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const IC = {
    deals: svg('M12 3 2 11h3v9h5v-6h4v6h5v-9h3zm0 2.700 5 4.100V18h-1v-6H8v6H7V9.800z'),
    ledger: svg('M6 2h11a3 3 0 0 1 3 3v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 2v16h12V5a1 1 0 0 0-1-1h-1v7l-2.500-1.500L11 11V4zm2 12h8v2H8z'),
    bank: svg('M12 2 2 7v2h20V7zM4 11v7h3v-7zm6.500 0v7h3v-7zM17 11v7h3v-7zM2 20h20v2H2z'),
    reports: svg('M5 21V3h14v18zm2-2h10V5H7zm2-2v-5h2v5zm4 0V8h2v9z'),
    check: svg('M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400z'),
    warn: svg('M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z'),
    clock: svg('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5h-2v6.400l5 3 1-1.700-4-2.300z'),
    lock: svg('M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z'),
    plus: svg('M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z'),
    back: svg('M15.400 7.400 14 6l-6 6 6 6 1.400-1.400L10.800 12z'),
    note: svg('M4 4h16v12H8l-4 4zm3 4v2h10V8zm0 4h7v-2H7z'),
    send: svg('M2 21 23 12 2 3v7l15 2-15 2z'),
    held: svg('M4 21V5l8-3 8 3v16h-6v-5h-4v5zm4-12h2V7H8zm6 0h2V7h-2zm-6 4h2v-2H8zm6 0h2v-2h-2z'),
    search: svg('M15.500 14h-.800l-.300-.300A6.500 6.500 0 1 0 14 15.500l.300.300v.800l5 5 1.500-1.500zm-6 0a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9z'),
    close: svg('M19 6.400 17.600 5 12 10.600 6.400 5 5 6.400 10.600 12 5 17.600 6.400 19 12 13.400 17.600 19 19 17.600 13.400 12z'),
    edit: svg('M3 17.300V21h3.700L17.800 9.900l-3.700-3.700zM20.700 7c.400-.400.400-1 0-1.400l-2.300-2.300a1 1 0 0 0-1.400 0l-1.800 1.800 3.700 3.700z'),
    help: svg('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2zm2.100-7.700-.900.900C13.500 12.900 13 13.500 13 15h-2v-.500c0-1.100.500-2.100 1.200-2.800l1.200-1.300A2 2 0 0 0 12 7a2 2 0 0 0-2 2H8a4 4 0 0 1 8 0c0 .900-.400 1.700-.900 2.300z'),
    ext: svg('M14 3h7v7h-2V6.400l-9.300 9.300-1.400-1.400L17.600 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z'),
    chev: svg('M8.600 16.600 13.200 12 8.600 7.400 10 6l6 6-6 6z'),
    down: svg('M7.400 8.600 12 13.200l4.600-4.600L18 10l-6 6-6-6z'),
    undo: svg('M12.500 8c-2.700 0-5.100 1-7 2.600L2 7v9h9l-3.600-3.600A8 8 0 0 1 20.100 16l2.400-.800A10.500 10.500 0 0 0 12.500 8z')
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => { n = +n || 0; const neg = n < 0; n = Math.abs(n); const s = n % 1 ? n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toLocaleString('en-CA'); return (neg ? '-' : '') + '$' + s; };
  /* money is added up in whole cents, never in floating dollars. An amount is digits, with optional thousands commas and up to
     two decimals ("15000", "15,000", "15,000.5", "0.15"); anything else is not an amount (parseCents gives NaN, parseAmt 0). */
  const AMT_RE = /^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/;
  const parseCents = (v) => { const s = String(v == null ? '' : v).trim(); if (!AMT_RE.test(s)) return NaN; const p = s.replace(/,/g, '').split('.'); return parseInt(p[0], 10) * 100 + (p[1] ? parseInt((p[1] + '0').slice(0, 2), 10) : 0); };
  const parseAmt = (v) => { const c = parseCents(v); return isFinite(c) ? c / 100 : 0; };
  const cents = (n) => Math.round((+n || 0) * 100);
  const sumC = (list) => list.reduce((a, x) => a + cents(x.amount), 0);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pd = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const fd = (iso) => { const d = pd(iso); return d ? `${MON[d.getMonth()]} ${d.getDate()}` : ''; };
  const fdl = (iso) => { const d = pd(iso); return d ? `${DAY[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}` : ''; };

  /* ---------- the made-up brokerage: deals ---------- */
  const TRUST = 'Harbourline Realty in trust';
  const DEALS = [
    { id: '2607', signed: '2026-10-27', prop: '21 Juniper Way', agent: 'Lena Ortiz', buyers: 'Dev and Mira Kapoor', sellers: 'Joyce Whitfield', status: 'Closed', closes: '2026-12-04', dep: 10000, price: 512000, fixed: ['held', 'Released at closing'],
      hist: { rid: 'R-1029', amount: 10000, date: '2026-10-28', chq: '000301', released: '2026-12-04' } },
    { id: '2609', signed: '2026-12-02', prop: '6 Osprey Lane', agent: 'Marcus Bell', buyers: 'Hannah Lee', sellers: 'Peter and Joan Szabo', status: 'Firm', closes: '2027-01-12', dep: 15000, price: 598000 },
    { id: '2611', signed: '2026-12-10', prop: '48 Birchmount Lane', agent: 'Marcus Bell', buyers: 'Tom and Aisha Greene', sellers: 'Ruth and Alan Abernathy', status: 'Firm', closes: '2027-01-08', dep: 20000, price: 689000, other: 'Stonebridge Realty (sellers)' },
    { id: '2612', signed: '2026-12-09', prop: '140 Kestrel Drive', agent: 'Marcus Bell', buyers: 'Victor and Ana Ruiz', sellers: 'Colin Marsh', status: 'Conditional', closes: '2027-02-02', dep: 10000, price: 455000 },
    { id: '2614', signed: '2026-12-10', prop: '9 Alder Court', agent: 'Lena Ortiz', buyers: 'Priya Nair', sellers: 'Gail and Simon Fraser', status: 'Firm', closes: '2027-01-22', dep: 25000, price: 812500, other: 'Stonebridge Realty (sellers)' },
    { id: '2615', signed: '2026-12-10', prop: '310 Quarry Road', agent: 'Marcus Bell', buyers: 'Owen and Grace Tully', sellers: 'Martin Oduya', status: 'Conditional', closes: '2027-02-05', dep: 12000, price: 574900 },
    { id: '2616', signed: '2026-12-10', prop: '77 Larch Street', agent: 'Lena Ortiz', buyers: 'Samuel Brandt', sellers: 'Wendy Cho', status: 'Firm', closes: '2027-01-15', dep: 30000, price: 905000, other: 'Stonebridge Realty (sellers)', payee: 'Stonebridge Realty in trust', heldBy: ['brokerage', 'the listing brokerage', 'Stonebridge Realty'] },
    { id: '2618', signed: '2026-12-09', prop: '5 Fenwick Close', agent: 'Lena Ortiz', buyers: 'Irene Castillo', sellers: 'Arthur Bly', status: 'Firm', closes: '2027-01-29', dep: 18000, price: 648000, payee: 'Clearwater Title in trust', heldBy: ['title', 'the title company', 'Clearwater Title'] }
  ];
  const D = {}; DEALS.forEach((d) => { D[d.id] = d; });
  const HOLD = [['ours', 'Our trust account'], ['brokerage', 'Another brokerage'], ['title', 'A title or escrow company']];
  const METH = [['cheque', 'Cheque'], ['wire', 'Wire'], ['etransfer', 'Electronic transfer']];
  const STATUS_TXT = { Firm: 'Firm means every condition in the contract has been met and the sale is going ahead.', Conditional: "Conditional means the sale still depends on conditions in the contract that haven't been met.", Closed: 'Closed means the sale is complete and the deposit has been released.' };

  /* ---------- the practice days ---------- */
  const pre2609 = () => ({ rid: 'R-1041', deal: '2609', holder: 'ours', hname: '', amount: 15000, date: '2026-12-03', from: 'buyers', method: 'cheque', chq: '000215', payable: 'trust', ref: '', notify: false, sent: true, pre: true });
  const pre2611 = () => ({ rid: 'R-1048', deal: '2611', holder: 'ours', hname: '', amount: 20000, date: '2026-12-11', from: 'buyers', method: 'cheque', chq: '000482', payable: 'trust', ref: '', notify: false, sent: true, pre: true });
  const pre2618 = () => ({ rid: 'R-1046', deal: '2618', holder: 'title', hname: 'Clearwater Title', amount: 18000, date: '2026-12-10', from: 'buyers', method: 'wire', chq: '', payable: '', ref: 'CT-2291', notify: false, sent: true, pre: true });
  const slip311 = () => ({ sid: 'BD-0311', date: '2026-12-04', items: ['R-1041'], total: 15000, pre: true });
  const SCN = {
    fri: () => ({ date: '2026-12-11', clock: '4:40 PM', deps: [pre2609()], slips: [slip311()], rno: 1048, sno: 312 }),
    mon: () => ({ date: '2026-12-14', clock: '9:05 AM', deps: [pre2609(), pre2618(), pre2611()], slips: [slip311()], rno: 1049, sno: 312 }),
    upd: () => ({ date: '2026-12-10', clock: '11:30 AM', deps: [pre2609()], slips: [slip311()], rno: 1046, sno: 312 })
  };

  /* ---------- state and events ---------- */
  let st = null, root = null, toastT = 0, seq = 0;
  const L = {}, cfg = { noFocus: false, noteText: null, speed: 1, cap: false };
  const on = (n, fn) => { (L[n] = L[n] || []).push(fn); };
  const emit = (n, a, b) => { let ok = true; (L[n] || []).forEach((f) => { if (f(a, b) === false) ok = false; }); return ok; };
  function reset(o) {
    o = o || {};
    const s = (SCN[o.scn] || SCN.fri)();
    st = { scn: o.scn || 'fri', date: o.date || s.date, clock: o.clock || s.clock, rel: '12.4',
      view: 'deals', did: null, tab: 'summary', q: '', ledOnly: false,
      deps: s.deps.map((d) => Object.assign({ seq: ++seq }, d)), slips: s.slips, notes: {}, moves: [], rno: s.rno, sno: s.sno, mno: 1,
      dlg: null, f: null, err: {}, opener: null, lastFocusKey: null };
    if (o.rel) st.rel = o.rel;
    if (o.view) st.view = o.view;
    if (o.deal) { st.view = 'deal'; st.did = o.deal; st.tab = o.tab || 'summary'; }
    if (root) { chrome(); render(); }
    return st;
  }
  const deal = () => D[st.did];
  const depsOf = (id) => st.deps.filter((d) => d.deal === id);
  const received = (id) => sumC(depsOf(id)) / 100;
  const fromName = (d) => (d.from === 'buyers' ? D[d.deal].buyers : d.from === 'other' ? 'Someone else' : '');
  const slipOf = (rid) => st.slips.find((s) => s.items.includes(rid));
  function bankState(d) {
    if (d.method === 'wire') return ['wire', 'In the bank (wire)'];
    if (d.method === 'etransfer') return ['wire', 'In the bank (transfer)'];
    const s = slipOf(d.rid); return s ? ['banked', 'Banked ' + fd(s.date)] : ['no', 'Not yet banked'];
  }
  function ledger() {
    const rows = [];
    st.deps.filter((d) => d.holder === 'ours').forEach((d) => { const b = bankState(d); rows.push({ id: d.rid, date: d.date, deal: d.deal, from: fromName(d) || 'Someone else', inn: d.amount, out: 0, kind: 'dep', bank: b[0], bankLabel: b[1], seq: d.seq }); });
    st.moves.forEach((m) => rows.push({ id: m.id, date: m.date, deal: m.deal, from: m.label, inn: 0, out: m.amount, kind: m.kind, bank: 'out', bankLabel: m.kind === 'general' ? 'Moved to general' : 'Paid out', seq: m.seq }));
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq));
    let bal = 0; rows.forEach((r) => { bal += cents(r.inn) - cents(r.out); r.bal = bal / 100; });
    return rows;
  }
  function depChip(id) {
    const d = D[id]; if (d.fixed) return d.fixed;
    const ds = depsOf(id), rec = sumC(ds), away = ds.find((x) => x.holder !== 'ours');
    if (away) return ['held', 'Held by ' + (away.hname || 'another firm')];
    if (!rec) return ['due', 'Outstanding ' + money(d.dep)];
    if (rec < cents(d.dep)) return ['bad', 'Short by ' + money((cents(d.dep) - rec) / 100)];
    return ['ok', 'Received ' + money(rec / 100)];
  }

  /* ---------- the window: chrome is built once; the content and the dialog are redrawn ---------- */
  function chrome() {
    root.innerHTML = `<header class="top"><span class="nm">Practice Back Office</span><span class="org">Harbourline Realty</span>
      <div class="rt"><span class="clock" id="aClock">${IC.clock}<span class="sr">Scenario time: </span><span id="aClockT"></span></span>
      ${window.Kit?.MODE === 'new' ? '<span class="rel" id="aRel"></span>' : ''}
      <button class="help" type="button" data-t="help">${IC.help}<span>Help</span></button><span class="me">You<span class="me2"> · Office admin</span></span></div></header>
      <div class="strip"><span class="stx">${esc(UI.strip || '')}</span><span id="toast" role="status" aria-live="polite"></span></div>
      <div class="abody"><nav class="side" aria-label="Practice Back Office">
        <button class="nv" type="button" data-t="nav:deals">${IC.deals}<span>Deals</span></button>
        <button class="nv" type="button" data-t="nav:ledger">${IC.ledger}<span>Trust ledger</span></button>
        <button class="nv" type="button" data-t="nav:bank">${IC.bank}<span>Bank deposits</span></button>
        <button class="nv off" type="button" data-t="nav:reports" aria-disabled="true" aria-describedby="repN">${IC.reports}<span>Reports</span><span class="tip" id="repN">Not part of this practice</span></button>
      </nav><main id="content"></main></div>
      <div id="dlgHost"></div><div id="alive" class="sr" aria-live="polite"></div>`;
  }
  function chromeUpdate() {
    const t = root.querySelector('#aClockT'), s = `${fdl(st.date)} · ${st.clock}`; if (t.textContent !== s) t.textContent = s;
    const r = root.querySelector('#aRel'), rs = 'Release ' + st.rel; if (r && r.textContent !== rs) r.textContent = rs;
    const cur = st.view === 'deal' ? 'deals' : st.view;
    root.querySelectorAll('.nv').forEach((e) => { if (e.dataset.t === 'nav:' + cur) e.setAttribute('aria-current', 'page'); else e.removeAttribute('aria-current'); });
    [root.querySelector('.top'), root.querySelector('.strip'), root.querySelector('.side'), root.querySelector('#content')].forEach((e) => { if (st.dlg) e.setAttribute('inert', ''); else e.removeAttribute('inert'); });
  }

  /* ---------- the views ---------- */
  const chip = (c, label) => `<span class="cp ${c}">${c === 'ok' ? IC.check : c === 'due' ? IC.clock : c === 'bad' ? IC.warn : c === 'held' ? IC.held : c === 'out' ? IC.warn : ''}<span>${esc(label)}</span></span>`;
  const stChip = (s) => `<span class="stc s-${s.toLowerCase()}">${s}</span>`;
  function dealRows() {
    const q = st.q.trim().toLowerCase();
    const list = DEALS.filter((d) => !q || [d.id, d.prop, d.agent, d.buyers].some((x) => x.toLowerCase().includes(q)));
    if (!list.length) return `<li class="none">No deals match “${esc(st.q)}”.</li>`;
    return list.map((d) => { const c = depChip(d.id);
      return `<li><button class="drow" type="button" data-t="deal:${d.id}"><span class="c-id"><span class="sr">Deal </span>${d.id}</span><span class="c-pr">${d.prop}</span>
        <span class="c-ag"><span class="sr">Agent: </span>${d.agent}</span><span class="c-by"><span class="sr">Buyers: </span>${d.buyers}</span><span class="c-st">${stChip(d.status)}</span>
        <span class="c-cl"><span class="sr">Closes </span>${fd(d.closes)}</span><span class="c-dp"><span class="sr">Deposit: </span>${chip(c[0], c[1])}</span></button></li>`; }).join('');
  }
  function viewDeals() {
    return `<div class="vhead"><div><h2 tabindex="-1">Deals</h2><p class="sub">${DEALS.length} open and recent deals</p></div></div>
      <div class="srch"><label for="dSearch" class="lb">Search deals</label><div class="sbox">${IC.search}<input id="dSearch" type="search" data-t="search" value="${esc(st.q)}" autocomplete="off" placeholder="Address, deal number, agent or buyer"></div></div>
      <div class="dtable"><div class="dhead" aria-hidden="true"><span>Deal</span><span>Property</span><span>Agent</span><span>Buyers</span><span>Status</span><span>Closes</span><span>Deposit</span></div>
      <ul class="drows" id="dealRows" aria-label="Deals">${dealRows()}</ul></div>`;
  }
  function viewDeal() {
    const d = deal(), tab = st.tab, TABS = [['summary', 'Summary'], ['deposits', 'Deposits'], ['commission', 'Commission'], ['documents', 'Documents']];
    let panel = '';
    if (tab === 'summary') {
      const terms = [AP.contractLine.replace('{amt}', money(d.dep)).replace('{payee}', d.payee || TRUST)];
      if (d.heldBy) terms.push(`Deposit held by: ${d.heldBy[1]} (${d.heldBy[2]})`);
      panel = `<div class="cards2"><section class="card"><h3>Parties and price</h3><dl class="kv"><div><dt>Buyers</dt><dd>${d.buyers}</dd></div><div><dt>Sellers</dt><dd>${d.sellers}</dd></div>
          <div><dt>Our agent</dt><dd>${d.agent} (buyers)</dd></div>${d.other ? `<div><dt>Other brokerage</dt><dd>${d.other}</dd></div>` : ''}<div><dt>Price</dt><dd class="num">${money(d.price)}</dd></div></dl></section>
        <section class="card terms" data-k="terms"><h3>Contract terms</h3><ul class="tl">${terms.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <p class="stx">${stChip(d.status)} <span>${STATUS_TXT[d.status]}</span></p><p class="cl">Closing: ${fdl(d.closes)}, ${d.closes.slice(0, 4)}</p></section></div>`;
    } else if (tab === 'deposits') {
      const h = d.hist, rec = h ? h.amount : received(d.id), out = h ? 0 : Math.max(0, (cents(d.dep) - cents(rec)) / 100), ds = depsOf(d.id), ns = st.notes[d.id] || [];
      panel = `<p class="depsum" data-k="depsum"><span>Contract deposit <b class="num">${money(d.dep)}</b></span><span>Received <b class="num">${money(rec)}</b></span>${h ? `<span>Released at closing <b class="num">${money(h.amount)}</b></span>` : `<span>Outstanding <b class="num">${money(out)}</b></span>`}</p>
        ${ns.length ? `<ul class="notes" aria-label="Notes">${ns.map((n) => `<li class="card note">${IC.note}<div><p>${esc(n.text)}</p><p class="nmeta">${fdl(n.date)}, ${n.at} · You${n.out && out > 0 ? ' · ' + chip('due', 'Deposit outstanding') : ''}</p></div></li>`).join('')}</ul>` : ''}
        ${h ? `<ul class="deps" aria-label="Deposit history"><li class="card dep"><div class="dl"><p class="dt"><b class="num">${money(h.amount)}</b><span class="rid">Receipt ${h.rid}</span>${chip('held', 'Released ' + fd(h.released))}</p>
          <p class="dd">Received ${fdl(h.date)} · From ${esc(d.buyers)} · Cheque ${h.chq} · Released to the sellers at closing</p></div></li></ul>`
          : ds.length ? `<ul class="deps" data-k="deplist" aria-label="Deposits">${ds.map((x) => depCard(x)).join('')}</ul>` : `<p class="empty card">No deposits recorded yet.</p>`}
        <div class="dbtns">${d.fixed ? '' : `<button class="btn" type="button" data-t="adddep">${IC.plus}Add deposit</button><button class="lnk" type="button" data-t="addnote">${IC.note}Add a note</button>`}</div>`;
    } else if (tab === 'commission') {
      const c = Math.round(d.price * 0.025 * 100) / 100, sh = Math.round(c * 0.7 * 100) / 100;
      panel = `<section class="card"><h3>Commission</h3><dl class="kv"><div><dt>Commission</dt><dd class="num">${money(c)} (2.5% of ${money(d.price)})</dd></div>
        <div><dt>${d.agent}'s share (70%)</dt><dd class="num">${money(sh)}</dd></div></dl>
        <p class="payrow"><button class="btn" type="button" data-t="paycomm" aria-disabled="true" aria-describedby="payN">Pay commission</button><span id="payN" class="muted">Available after closing</span></p></section>`;
    } else {
      panel = `<section class="card"><h3>Documents</h3><ul class="docs"><li>${IC.note}<span>Agreement of purchase and sale · signed ${fd(d.signed)}</span></li><li>${IC.note}<span>Schedule A · deposit terms</span></li><li>${IC.note}<span>Buyer representation agreement</span></li></ul></section>`;
    }
    return `<button class="lnk backl" type="button" data-t="back">${IC.back}Deals</button>
      <div class="rhead"><div><h2 tabindex="-1">Deal ${d.id} · ${d.prop}</h2><p class="rmeta">${stChip(d.status)}<span>Closes ${fdl(d.closes)}</span><span>Agent: ${d.agent}</span></p></div></div>
      <div class="tabs" role="tablist" aria-label="Deal ${d.id}">${TABS.map((t) => `<button type="button" role="tab" id="tab-${t[0]}" aria-controls="tpanel" aria-selected="${tab === t[0]}" tabindex="${tab === t[0] ? 0 : -1}" class="tab" data-t="tab:${t[0]}">${t[1]}</button>`).join('')}</div>
      <div role="tabpanel" id="tpanel" aria-labelledby="tab-${tab}">${panel}</div>`;
  }
  function depCard(x) {
    const hold = x.holder === 'ours' ? chip('ok', 'Our trust account') : chip('held', 'Held by ' + (x.hname || 'another firm'));
    const how = x.method === 'cheque' ? `Cheque ${esc(x.chq)}` : x.method === 'wire' ? `Wire${x.ref ? ' ' + esc(x.ref) : ''}` : x.method === 'etransfer' ? 'Electronic transfer' : '';
    return `<li class="card dep" data-k="dep:${x.rid}"><div class="dl"><p class="dt"><b class="num">${money(x.amount)}</b><span class="rid">Receipt ${x.rid}</span>${hold}</p>
      <p class="dd">Received ${fdl(x.date)} · From ${esc(fromName(x) || 'Someone else')}${how ? ' · ' + how : ''}${x.notify ? ' · Agent and broker told' : ''}</p></div>
      <div class="dr">${x.sent ? chip('ok', 'Receipt sent') : `<button class="btn sm" type="button" data-t="sendrcpt:${x.rid}">${IC.send}Send receipt<span class="sr"> ${x.rid}</span></button>`}
      <button class="lnk sm" type="button" data-t="depedit:${x.rid}">${IC.edit}Edit<span class="sr"> receipt ${x.rid}</span></button></div></li>`;
  }
  function viewLedger() {
    let rows = ledger(); const all = rows.length;
    if (st.ledOnly) rows = rows.filter((r) => r.bank === 'no');
    const bal = all ? ledger()[all - 1].bal : 0;
    return `<div class="vhead"><div><h2 tabindex="-1">Trust ledger</h2><p class="sub">Harbourline Realty trust account · Balance <b class="num">${money(bal)}</b></p></div>
        <button class="btn sec tog" type="button" data-t="ledfilter" aria-pressed="${st.ledOnly}">${st.ledOnly ? IC.check : ''}Not yet banked</button></div>
      <div class="tscroll" data-k="ledtable"><table class="ltab" role="table"><caption class="sr">Trust ledger${st.ledOnly ? ', not yet banked only' : ''}</caption>
        <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Date</th><th role="columnheader" scope="col">Deal</th><th role="columnheader" scope="col">From</th><th role="columnheader" scope="col" class="n">Money in</th><th role="columnheader" scope="col" class="n">Money out</th><th role="columnheader" scope="col">Banked?</th><th role="columnheader" scope="col" class="n">Balance</th></tr></thead>
        <tbody role="rowgroup">${rows.length ? rows.map((r) => `<tr role="row" data-k="led:${r.id}"><td role="cell" data-l="Date">${fd(r.date)}</td><td role="cell" data-l="Deal">${r.deal} · ${D[r.deal].prop}</td><td role="cell" data-l="From">${esc(r.from)}</td>
          <td role="cell" data-l="Money in" class="n">${r.inn ? money(r.inn) : '<span class="sr">none</span>'}</td><td role="cell" data-l="Money out" class="n">${r.out ? money(r.out) : '<span class="sr">none</span>'}</td>
          <td role="cell" data-l="Banked?">${chip(r.bank === 'no' ? 'due' : r.bank === 'out' ? 'out' : 'ok', r.bankLabel)}${r.kind !== 'dep' ? ` <button class="lnk sm" type="button" data-t="movrev:${r.id}">${IC.undo}Reverse<span class="sr"> entry ${r.id}</span></button>` : ''}</td>
          <td role="cell" data-l="Balance" class="n">${money(r.bal)}</td></tr>`).join('') : `<tr role="row"><td role="cell" colspan="7" class="none">Nothing is waiting to be banked.</td></tr>`}</tbody></table></div>
      <p class="lnote">Deposits held by another brokerage or a title company never appear here. They're recorded on the deal.</p>`;
  }
  function viewBank() {
    const sl = st.slips.slice().reverse();
    return `<div class="vhead"><div><h2 tabindex="-1">Bank deposits</h2><p class="sub">Slips for cheques taken to the bank</p></div>
        <button class="btn" type="button" data-t="newslip">${cfg.reviseSlip ? IC.edit + "Edit" : IC.plus + "New bank deposit slip"}</button></div>
      <ul class="slips" data-k="sliplist" aria-label="Bank deposit slips">${sl.map((s) => { const future = s.date > st.date;
        return `<li class="card slip" data-k="slip:${s.sid}"><div class="sh"><h3>Slip ${s.sid}</h3>${future ? chip('due', 'Ready for ' + fdl(s.date)) : chip('ok', 'Banked ' + fd(s.date))}</div>
        <p class="dd">Take to the bank on ${fdl(s.date)} · ${s.items.length} ${s.items.length === 1 ? 'cheque' : 'cheques'} · <b class="num">${money(s.total)}</b></p>
        <ul class="sitems">${s.items.map((rid) => { const x = st.deps.find((y) => y.rid === rid); return x ? `<li>${rid} · Deal ${x.deal} · ${D[x.deal].prop} · Cheque ${esc(x.chq)} · <span class="num">${money(x.amount)}</span></li>` : ''; }).join('')}</ul></li>`; }).join('')}</ul>
      <p class="lnote">${esc(AP.wiresNote)}.</p>`;
  }

  /* ---------- dialogs ---------- */
  const errOf = (k) => (st.err[k] ? `<p class="ferr" id="e-${k}">${IC.warn}<span>${st.err[k]}</span></p>` : '');
  const inv = (k) => (st.err[k] ? ` aria-invalid="true" aria-describedby="e-${k}"` : '');
  function shortInfo(f) {
    const d = D[f.deal], amt = cents(parseAmt(f.amount)), before = sumC(depsOf(f.deal).filter((x) => x.rid !== f.rid));
    const out = cents(d.dep) - before - amt;               /* what is still outstanding on the deal once this amount is in, from every receipt */
    return { show: st.rel === '12.4' && amt > 0 && out > 0, out: out / 100, first: before === 0 };
  }
  /* first receipt on the deal: the two-sentence banner from the release (the shortfall is this amount's own); an earlier receipt: only what is still outstanding */
  const shortText = (s) => (s.first ? AP.shortBannerFirst : AP.shortBanner).replace(/\{x\}/g, money(s.out));
  function shortHtml(f) {
    const s = shortInfo(f); if (!s.show) return '';
    return `<div class="short" data-k="short">${IC.warn}<div><p class="stxt">${esc(shortText(s))}</p>
      <label class="chk"><input type="checkbox" data-t="notify"${f.notify ? ' checked' : ''}> ${esc(AP.tellToday)}</label></div></div>`;
  }
  function dialog() {
    const f = st.f; if (!st.dlg || !f) return '';
    const head = (t, s) => `<div class="dh"><h2 id="dlgT" tabindex="-1">${t}</h2>${s ? `<p class="sum">${s}</p>` : ''}</div>`;
    const sumErr = Object.keys(st.err).length ? `<p class="errsum" role="alert">${IC.warn}<span>${Object.keys(st.err).length === 1 ? 'One thing needs fixing before you can save.' : Object.keys(st.err).length + ' things need fixing before you can save.'}</span></p>` : '';
    if (st.dlg === 'dep') {
      const d = D[f.deal], r124 = st.rel === '12.4';
      const sel = (key, list, val, lbl, id) => `<label class="lb" for="${id}">${lbl}${key === 'method' && window.Kit?.MODE !== 'cap' ? ' <span class="req">Required</span>' : ''}</label><select id="${id}" data-t="${key}"${inv(key)}><option value=""${!val ? ' selected' : ''}>Choose…</option>${list.map((o) => `<option value="${o[0]}"${val === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>${errOf(key)}`;
      const holder = r124 ? `<fieldset class="fl hold" data-k="holder"${st.err.holder ? ' aria-describedby="e-holder"' : ''}><legend class="lb">Who holds this deposit? <span class="req">Required</span></legend>
          <div class="rads">${HOLD.map((h) => `<label class="rad${f.holder === h[0] ? ' on' : ''}"><input type="radio" name="dHold" value="${h[0]}" data-t="holder:${h[0]}"${f.holder === h[0] ? ' checked' : ''}><span>${h[1]}</span></label>`).join('')}</div>${errOf('holder')}
          ${f.holder === 'brokerage' || f.holder === 'title' ? `<div class="fl sub"><label class="lb" for="dName">Name <span class="req">Required</span></label><input id="dName" class="in" type="text" data-t="hname" value="${esc(f.hname)}" autocomplete="off"${inv('hname')}>${errOf('hname')}</div>` : ''}</fieldset>` : '';
      const more = !r124 ? `<div class="fl more"><button class="lnk" type="button" data-t="more" aria-expanded="${!!f.more}" aria-controls="dMore">${f.more ? IC.down : IC.chev}More options</button>
          <div id="dMore"${f.more ? '' : ' hidden'}><label class="chk"><input type="checkbox" data-t="held123"${f.held ? ' checked' : ''}> Held by another brokerage</label>
          ${f.held ? `<div class="fl sub"><label class="lb" for="dName">Name <span class="req">Required</span></label><input id="dName" class="in" type="text" data-t="hname" value="${esc(f.hname)}" autocomplete="off"${inv('hname')}>${errOf('hname')}</div>` : ''}</div></div>` : '';
      const froms = [['buyers', d.buyers], ['other', 'Someone else']];
      const chq = f.method === 'cheque' ? `<div class="fl"><label class="lb" for="dChq">Cheque number</label><input id="dChq" class="in" type="text" inputmode="numeric" data-t="chq" value="${esc(f.chq)}" autocomplete="off"${inv('chq')}>${errOf('chq')}</div>
          <div class="fl">${sel('payable', [['trust', d.payee || TRUST], ['other', 'Someone else']], f.payable, 'Payable to', 'dPay')}</div>` : f.method === 'wire' ? `<div class="fl"><label class="lb" for="dRef">Reference <span class="opt">(optional)</span></label><input id="dRef" class="in" type="text" data-t="wref" value="${esc(f.ref)}" autocomplete="off"></div>` : '';
      const block = f.method === 'cheque' && f.payable === 'other' && oursOf(f) ? `<p class="block" data-k="block" role="alert">${IC.warn}<span>${esc(AP.payableBlock)}</span></p>` : '';
      return `<div class="dlg"><div class="dlg-box depd${r124 ? '' : ' r123'}" role="dialog" aria-labelledby="dlgT" aria-describedby="dlgS">
        <div class="dh"><h2 id="dlgT" tabindex="-1">${f.mode === 'edit' ? 'Edit deposit ' + f.rid : 'Add deposit'}</h2><p class="sum" id="dlgS">Deal ${d.id} · ${d.prop} · Contract deposit ${money(d.dep)}, payable to ${d.payee || TRUST}</p></div>
        <div class="db">${sumErr}${holder}
          <div class="fl amt"><label class="lb" for="dAmt">Amount received</label><div class="money"><span aria-hidden="true">$</span><input id="dAmt" class="in" type="text" inputmode="decimal" data-t="amount" value="${esc(f.amount)}" autocomplete="off"${inv('amount')}></div>${errOf('amount')}
            <div id="shortHost" role="status">${shortHtml(f)}</div></div>
          <div class="g2"><div class="fl"><label class="lb" for="dDate">Date received</label><input id="dDate" class="in" type="date" data-t="date" value="${esc(f.date)}" min="2026-11-01" max="2027-01-31"${inv('date')}>${errOf('date')}</div>
            <div class="fl">${sel('from', froms, f.from, 'Received from', 'dFrom')}</div>
            <div class="fl">${sel('method', METH, f.method, 'Method', 'dMeth')}</div>${chq}</div>
          ${block}${more}</div>
        <div class="dact">${f.mode === 'edit' ? '<button class="btn warn sec" type="button" data-t="depdel">Delete deposit</button>' : ''}<span class="sp"></span><button class="btn sec" type="button" data-t="cancel">Cancel</button><button class="btn" type="button" data-t="save"${block ? ' aria-disabled="true"' : ''}>Save deposit</button></div></div></div>`;
    }
    if (st.dlg === 'note') {
      const d = D[f.deal];
      return `<div class="dlg"><div class="dlg-box sm" role="dialog" aria-labelledby="dlgT">${head('Add a note', `Deal ${d.id} · ${d.prop}`)}
        <div class="db"><div class="fl"><label class="lb" for="nText">Note</label><textarea id="nText" class="in" rows="3" data-t="notetext"${inv('notetext')}>${esc(f.text)}</textarea>${errOf('notetext')}</div>
        <label class="chk"><input type="checkbox" data-t="noteout"${f.out ? ' checked' : ''}> ${esc(AP.noteTick)}</label></div>
        <div class="dact"><span class="sp"></span><button class="btn sec" type="button" data-t="notecancel">Cancel</button><button class="btn" type="button" data-t="notesave">Save note</button></div></div></div>`;
    }
    if (st.dlg === 'slip') {
      const list = st.deps.filter((x) => x.holder === 'ours' && x.method === 'cheque' && (!slipOf(x.rid) || (f.sid && !slipOf(x.rid).pre)));
      const tot = sumC(list.filter((x) => f.items[x.rid])) / 100;
      return `<div class="dlg"><div class="dlg-box" role="dialog" aria-labelledby="dlgT">${head(f.sid ? 'Slip ' + f.sid : 'New bank deposit slip', 'Harbourline Realty trust account')}
        <div class="db">${sumErr}<fieldset class="fl"${st.err.items ? ' aria-describedby="e-items"' : ''}><legend class="lb">Receipted cheques not yet banked</legend>
          ${list.length ? `<ul class="slist">${list.map((x) => `<li><label class="chk big"><input type="checkbox" data-t="slipitem:${x.rid}"${f.items[x.rid] ? ' checked' : ''}><span><b>${x.rid} · Deal ${x.deal} · ${D[x.deal].prop}</b><span>Cheque ${esc(x.chq)} · Received ${fdl(x.date)} · <span class="num">${money(x.amount)}</span></span></span></label></li>`).join('')}</ul>` : '<p class="empty">No cheques are waiting to be banked.</p>'}
          ${errOf('items')}</fieldset>
          <p class="stot">Total <b class="num" id="slipTot">${money(tot)}</b></p>
          <div class="fl"><label class="lb" for="sDate">Take to the bank on</label><input id="sDate" class="in" type="date" data-t="slipdate" value="${esc(f.date)}" min="2026-11-01" max="2027-01-31"${inv('slipdate')}>${errOf('slipdate')}</div>
          <p class="muted">${esc(AP.wiresNote)}.</p></div>
        <div class="dact"><span class="sp"></span><button class="btn sec" type="button" data-t="slipcancel">Cancel</button><button class="btn" type="button" data-t="slipsave">Save slip</button></div></div></div>`;
    }
    if (st.dlg === 'help') {
      const P = LN.POLICY || { lines: [] };
      return `<div class="dlg drawer-wrap"><div class="dlg-box drawer" role="dialog" aria-labelledby="dlgT">
        <div class="dh row"><h2 id="dlgT" tabindex="-1">Help</h2><button class="icb" type="button" data-t="helpclose" aria-label="Close help">${IC.close}</button></div>
        <div class="db"><h3 class="hh" id="hHead">Help for deposits</h3><p class="muted">Each opens in a new tab.</p>
          <ul class="hres" aria-labelledby="hHead">
            <li><a href="../help.html" target="_blank" rel="noopener" data-t="help:article">${IC.ext}<span><b>Record a deposit on a deal</b><span>Help article · 3 min read</span></span></a></li>
            <li><a href="../docs/Record-a-deposit-job-aid.pdf" target="_blank" rel="noopener" data-t="help:jobaid">${IC.ext}<span><b>Job aid: record a buyer's deposit</b><span>PDF · one page</span></span></a></li>
            <li><a href="../video.html" target="_blank" rel="noopener" data-t="help:video">${IC.ext}<span><b>Video: Record a buyer's deposit</b><span><!-- gen:helpvideo -->3 min<!-- /gen:helpvideo --> · captions and transcript</span></span></a></li></ul>
          <section class="pol"><h3>${esc(P.title)}</h3><ol>${P.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol></section></div></div></div>`;
    }
    return '';
  }

  /* ---------- drawing, with focus kept where it was ---------- */
  let wantFocus = null;
  function render() {
    if (!root) return;
    const a = document.activeElement, inApp = a && root.contains(a) && a !== document.body;
    const key = wantFocus || (inApp && a.dataset ? a.dataset.t : null), inContent = inApp && !!a.closest('#content'), inDlg = inApp && !!a.closest('#dlgHost');
    const c = root.querySelector('#content'), sy = c.scrollTop, prevKey = c.dataset.v;
    const vkey = st.view + ':' + (st.did || '') + ':' + st.tab;
    c.innerHTML = st.view === 'deals' ? viewDeals() : st.view === 'deal' ? viewDeal() : st.view === 'ledger' ? viewLedger() : viewBank();
    c.dataset.v = vkey; c.scrollTop = prevKey === vkey ? sy : 0;
    const host = root.querySelector('#dlgHost'), had = !!host.firstChild, db0 = host.querySelector('.db'), dsy = db0 ? db0.scrollTop : 0, hadDlg = host.dataset.d || '';
    const sel = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && inApp ? [a.selectionStart, a.selectionEnd] : null;
    host.innerHTML = dialog(); host.dataset.d = st.dlg || '';
    const db1 = host.querySelector('.db'); if (db1 && hadDlg === st.dlg) db1.scrollTop = dsy;
    chromeUpdate();
    emit('render');
    if (cfg.noFocus) { wantFocus = null; return; }
    wantFocus = null;
    const fx = (e) => focusIn(e);
    if (st.dlg && (!had || hadDlg !== st.dlg)) { const h = host.querySelector('#dlgT'); if (h) fx(h); return; }
    if (!inApp || (a.isConnected && document.activeElement === a)) return;
    const e = key ? root.querySelector(`[data-t="${CSS.escape(key)}"]`) : null;
    if (e && !e.disabled) { fx(e); if (sel && sel[0] != null) { try { e.setSelectionRange(sel[0], sel[1]); } catch (err) { /* not a text field */ } } return; }
    if (inDlg && st.dlg) { const h = host.querySelector('#dlgT'); if (h) fx(h); return; }
    if (inDlg && st.opener) { const o = root.querySelector(`[data-t="${CSS.escape(st.opener)}"]`); if (o && !o.disabled) { fx(o); return; } }
    if (inContent || inDlg) focusHead();
  }
  function focusHead() { const h = root.querySelector('#content h2'); if (h) h.focus({ preventScroll: true }); }
  function announce(t) { const e = root && root.querySelector('#alive'); if (!e) return; e.textContent = ''; setTimeout(() => { e.textContent = t; }, 60); }
  /* the confirmation takes the place of the practice-copy strip for a few seconds, so it never covers a control */
  function toast(t, warn) {
    if (!root || cfg.cap) return;
    const e = root.querySelector('#toast'), sp = root.querySelector('.strip'); clearTimeout(toastT);
    e.innerHTML = t ? `${warn ? IC.warn : IC.check}<span>${esc(t)}</span>` : ''; sp.classList.toggle('toasting', !!t); sp.classList.toggle('warn', !!(t && warn));
    if (t) toastT = setTimeout(() => { e.innerHTML = ''; sp.classList.remove('toasting', 'warn'); }, 4200 / (cfg.speed || 1));
  }
  /* bring a control into view inside the pane that scrolls it (never the stage itself), then it can take focus without a jump */
  function reveal(e) {
    if (!e || !e.getBoundingClientRect) return e;
    for (let p = e.parentElement; p && p !== document.body && p.id !== 'stage'; p = p.parentElement) {
      if (p.scrollHeight <= p.clientHeight + 1 || !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) continue;
      const r = e.getBoundingClientRect(), b = p.getBoundingClientRect(), k = p.offsetHeight ? b.height / p.offsetHeight : 1;
      if (r.top < b.top + 4) p.scrollTop -= (b.top - r.top + 12) / k; else if (r.bottom > b.bottom - 4) p.scrollTop += (r.bottom - b.bottom + 12) / k;
    }
    return e;
  }
  function focusIn(e) { if (!e) return false; e.focus({ preventScroll: true }); reveal(e); return true; }
  /* small, in-place updates while someone types, so the field never loses its place */
  function patchShort() {
    const h = root.querySelector('#shortHost'); if (!h || !st.f) return;
    const s = shortInfo(st.f), has = h.querySelector('.short');
    if (s.show && has) { const p = has.querySelector('.stxt'), t = shortText(s); if (p.textContent !== t) p.textContent = t; }
    else if (s.show !== !!has) h.innerHTML = shortHtml(st.f);
  }
  function clearErr(k) {
    if (!st.err[k]) return; delete st.err[k];
    const e = root.querySelector('#e-' + k); if (e) e.remove();
    const i = root.querySelector(`[data-t="${k}"]`); if (i) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
    const s = root.querySelector('.errsum'); if (s && !Object.keys(st.err).length) s.remove();
  }

  /* ---------- actions ---------- */
  function go(v) { if (st.dlg && st.dlg !== 'help') closeDlg(true); st.view = v; st.dlg = null; st.f = null; st.err = {}; render(); emit('view', v); }
  function openDeal(id, tab) {
    if (!D[id]) return false;
    st.view = 'deal'; st.did = id; st.tab = tab || 'summary'; st.dlg = null; st.f = null; render(); emit('view', 'deal'); return true;
  }
  function closeDlg(quiet) { const was = st.dlg; st.dlg = null; st.f = null; st.err = {}; if (!quiet) render(); emit('dialog', null, was); }
  function openDlg(name, f, act) { st.opener = act; st.dlg = name; st.err = {}; st.f = f; render(); emit('dialog', name); }
  /* is this deposit coming into our own trust account? (only then must a cheque be payable to us in trust) */
  function oursOf(f) { return st.rel === '12.4' ? (!f.holder || f.holder === 'ours') : !f.held; }
  function blankDep(id) { return { kind: 'dep', mode: 'add', deal: id, holder: null, hname: '', amount: '', notify: false, date: st.date, from: '', method: '', chq: '', payable: '', ref: '', more: false, held: false }; }
  function validate(f) {
    const e = {}, r124 = st.rel === '12.4';
    if (r124 && !f.holder) e.holder = 'Choose who holds this deposit.';
    const away = r124 ? (f.holder === 'brokerage' || f.holder === 'title') : f.held;
    if (away && !f.hname.trim()) e.hname = 'Type the name of whoever holds it.';
    const c = parseCents(f.amount);
    if (String(f.amount == null ? '' : f.amount).trim() && !isFinite(c)) e.amount = 'Enter the amount in dollars, like 15,000.';
    else if (!(c > 0)) e.amount = 'Enter the amount received.';
    if (!f.date) e.date = 'Enter the date it was received.';
    if (!f.from) e.from = 'Choose who it came from.';
    if (!f.method) e.method = 'Choose a method.';
    if (f.method === 'cheque') {
      if (!f.chq.trim()) e.chq = 'Enter the cheque number.';
      if (!f.payable) e.payable = 'Choose who the cheque is payable to.';
    }
    return e;
  }
  function exec(act, o) {
    o = o || {};
    const i = act.indexOf(':'), k = i < 0 ? act : act.slice(0, i), v = i < 0 ? '' : act.slice(i + 1);
    const f = st.f;
    switch (k) {
      case 'nav':
        if (v === 'reports') { if (!o.quiet) toast("Reports isn't part of this practice."); return false; }
        go(v); break;
      case 'back': go('deals'); break;
      case 'deal': if (!openDeal(v)) return false; break;
      case 'search': st.q = o.value != null ? o.value : st.q; { const r = root.querySelector('#dealRows'); if (r) r.innerHTML = dealRows(); } emit('did', act); return true;
      case 'tab': if (!st.did) return false; st.tab = v; render(); break;
      case 'adddep': if (!st.did || D[st.did].fixed) return false; openDlg('dep', blankDep(st.did), act); break;
      case 'depedit': {
        const x = st.deps.find((y) => y.rid === v); if (!x) return false;
        { const sl = slipOf(x.rid); if (sl) { const t = `This receipt is on slip ${sl.sid}. It can't be changed here.`; if (!o.quiet) toast(t, true); announce(t); emit('locked', x); return false; } }
        if (st.did !== x.deal || st.view !== 'deal') { st.view = 'deal'; st.did = x.deal; st.tab = 'deposits'; }
        openDlg('dep', { kind: 'dep', mode: 'edit', rid: x.rid, deal: x.deal, holder: x.holder, hname: x.hname, amount: String(x.amount), notify: x.notify, date: x.date, from: x.from, method: x.method, chq: x.chq, payable: x.payable, ref: x.ref, more: x.holder === 'brokerage', held: x.holder === 'brokerage' }, act);
        break;
      }
      case 'holder': if (!f || f.kind !== 'dep') return false; f.holder = v; if (v === 'ours') f.hname = ''; delete st.err.holder; render(); emit('form', 'holder'); break;
      case 'hname': if (!f || f.kind !== 'dep') return false; f.hname = o.value != null ? o.value : f.hname; clearErr('hname'); emit('form', 'hname'); return true;
      case 'amount': if (!f || f.kind !== 'dep') return false; f.amount = o.value != null ? o.value : f.amount; clearErr('amount'); patchShort(); emit('form', 'amount'); return true;
      case 'notify': if (!f || f.kind !== 'dep') return false; f.notify = o.checked != null ? !!o.checked : !f.notify; emit('form', 'notify'); return true;
      case 'date': if (!f || f.kind !== 'dep') return false; f.date = o.value != null ? o.value : f.date; clearErr('date'); emit('form', 'date'); return true;
      case 'from': if (!f || f.kind !== 'dep') return false; f.from = o.value != null ? o.value : v; delete st.err.from; render(); emit('form', 'from'); break;
      case 'method': if (!f || f.kind !== 'dep') return false; f.method = o.value != null ? o.value : v; ['method', 'chq', 'payable'].forEach((x) => delete st.err[x]); render(); emit('form', 'method'); break;
      case 'chq': if (!f || f.kind !== 'dep') return false; f.chq = o.value != null ? o.value : f.chq; clearErr('chq'); emit('form', 'chq'); return true;
      case 'payable': if (!f || f.kind !== 'dep') return false; f.payable = o.value != null ? o.value : v; delete st.err.payable; render(); emit('form', 'payable'); break;
      case 'wref': if (!f || f.kind !== 'dep') return false; f.ref = o.value != null ? o.value : f.ref; return true;
      case 'more': if (!f || f.kind !== 'dep') return false; f.more = !f.more; wantFocus = 'more'; render(); break;
      case 'held123': if (!f || f.kind !== 'dep') return false; f.held = o.checked != null ? !!o.checked : !f.held; if (!f.held) f.hname = ''; render(); emit('form', 'held123'); break;
      case 'cancel': if (st.dlg !== 'dep') return false; closeDlg(); break;
      case 'save': {
        if (!f || f.kind !== 'dep') return false;
        if (f.method === 'cheque' && f.payable === 'other' && oursOf(f)) { announce(AP.payableBlock); const b = root.querySelector('[data-k="block"]'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } emit('blocked', f); return false; }
        const e = validate(f);
        if (Object.keys(e).length) { st.err = e; wantFocus = null; render(); const first = root.querySelector('.dlg-box [aria-invalid="true"], .dlg-box fieldset[aria-describedby] input'); if (first && !cfg.noFocus) { focusIn(first); reveal(first.closest('.fl') || first); } announce(Object.values(e)[0]); emit('invalid', e); return false; }
        const r124 = st.rel === '12.4', holder = r124 ? f.holder : (f.held ? 'brokerage' : 'ours');
        const rec = { deal: f.deal, holder, hname: holder === 'ours' ? '' : f.hname.trim(), amount: parseAmt(f.amount), date: f.date, from: f.from, method: f.method,
          chq: f.method === 'cheque' ? f.chq.trim() : '', payable: f.method === 'cheque' ? f.payable : '', ref: f.method === 'wire' ? f.ref.trim() : '', notify: !!(f.notify && shortInfo(f).show), at: st.clock };
        let x, isNew = f.mode !== 'edit';
        if (isNew) { x = Object.assign({ rid: 'R-' + st.rno++, sent: false, seq: ++seq }, rec); st.deps.push(x); }
        else { x = st.deps.find((y) => y.rid === f.rid); Object.assign(x, rec); }
        st.tab = 'deposits'; wantFocus = isNew ? 'sendrcpt:' + x.rid : 'depedit:' + x.rid;
        closeDlg(); if (!o.quiet) toast(isNew ? `Deposit saved. Receipt ${x.rid} is ready to send.` : `Deposit ${x.rid} updated.`);
        emit('saved', Object.assign({}, x), isNew); break;
      }
      case 'depdel': {
        if (!f || f.kind !== 'dep' || f.mode !== 'edit') return false;
        const j = st.deps.findIndex((y) => y.rid === f.rid); if (j < 0 || slipOf(f.rid)) return false;
        const x = st.deps.splice(j, 1)[0]; st.slips.forEach((s) => { if (s.items.includes(x.rid) && !s.pre) { s.items = s.items.filter((r) => r !== x.rid); s.total -= x.amount; } });
        st.slips = st.slips.filter((s) => s.items.length);
        st.tab = 'deposits'; closeDlg(); if (!o.quiet) toast(`Deposit ${x.rid} deleted.`); emit('deleted', x); break;
      }
      case 'sendrcpt': {
        const x = st.deps.find((y) => y.rid === v); if (!x || x.sent) return false;
        x.sent = true; const d = D[x.deal]; wantFocus = 'depedit:' + x.rid; render();
        if (!o.quiet) toast(`Receipt ${x.rid} sent to ${d.agent} and ${d.buyers}.`); emit('sent', Object.assign({}, x)); break;
      }
      case 'addnote': if (!st.did) return false; openDlg('note', { kind: 'note', deal: st.did, text: cfg.noteText ? cfg.noteText(st.did) || '' : '', out: false }, act); break;
      case 'notetext': if (!f || f.kind !== 'note') return false; f.text = o.value != null ? o.value : f.text; clearErr('notetext'); return true;
      case 'noteout': if (!f || f.kind !== 'note') return false; f.out = o.checked != null ? !!o.checked : !f.out; emit('form', 'noteout'); return true;
      case 'notecancel': if (st.dlg !== 'note') return false; closeDlg(); break;
      case 'notesave': {
        if (!f || f.kind !== 'note') return false;
        if (!f.text.trim()) { st.err = { notetext: 'Type the note.' }; render(); const t = root.querySelector('#nText'); if (t && !cfg.noFocus) focusIn(t); announce(st.err.notetext); return false; }
        const n = { deal: f.deal, text: f.text.trim(), out: !!f.out, date: st.date, at: st.clock };
        (st.notes[f.deal] = st.notes[f.deal] || []).unshift(n);
        st.tab = 'deposits'; closeDlg(); if (!o.quiet) toast('Note saved on the deal.'); emit('noted', Object.assign({}, n)); break;
      }
      case 'ledfilter': st.ledOnly = !st.ledOnly; wantFocus = 'ledfilter'; render(); break;
      case 'movrev': {
        const j = st.moves.findIndex((m) => m.id === v); if (j < 0) return false;
        st.moves.splice(j, 1); render(); if (!o.quiet) toast('Entry reversed. The money is back in trust.'); emit('moved', null); break;
      }
      case 'newslip': {
        const draft = cfg.reviseSlip && st.slips.find(s=>!s.pre);
        openDlg('slip', draft ? {kind:'slip', sid:draft.sid, date:draft.date,
          items:Object.fromEntries(st.slips.filter(s=>!s.pre).flatMap(s=>s.items).map(id=>[id,true]))} : {kind:'slip',items:{},date:''}, act);
        break;
      }
      case 'slipitem': if (!f || f.kind !== 'slip') return false; f.items[v] = o.checked != null ? !!o.checked : !f.items[v]; clearErr('items'); { const t = root.querySelector('#slipTot'); if (t) t.textContent = money(sumC(st.deps.filter((x) => f.items[x.rid])) / 100); } emit('form', act); return true;
      case 'slipdate': if (!f || f.kind !== 'slip') return false; f.date = o.value != null ? o.value : f.date; clearErr('slipdate'); emit('form', 'slipdate'); return true;
      case 'slipcancel': if (st.dlg !== 'slip') return false; closeDlg(); break;
      case 'slipsave': {
        if (!f || f.kind !== 'slip') return false;
        const items = Object.keys(f.items).filter((r) => f.items[r]), e = {};
        if (!items.length) e.items = 'Tick at least one cheque.';
        if (!f.date) e.slipdate = 'Choose the day you take it to the bank.';
        if (Object.keys(e).length) { st.err = e; render(); announce(Object.values(e)[0]); return false; }
        const s = { sid: f.sid || 'BD-0' + st.sno++, date: f.date, items, total: sumC(st.deps.filter((x) => items.includes(x.rid))) / 100, at: st.clock };
        if (f.sid) {
          // The edited bank run replaces Monday's slips only when the learner saves.
          st.slips = st.slips.filter(row=>row.pre).concat(s);
        }
        else st.slips.push(s);
        closeDlg(); if (!o.quiet) toast(`Slip ${s.sid} saved for ${fdl(s.date)}.`); emit('slipped', Object.assign({}, s, { items: items.slice() })); break;
      }
      case 'paycomm': if (!o.quiet) toast('Pay commission is available after closing.'); return false;
      case 'help': if (st.dlg === 'help') return false; openDlg('help', { kind: 'help', back: st.dlg }, act); break;
      case 'helpclose': if (st.dlg !== 'help') return false; closeDlg(); break;
      default: return false;
    }
    emit('did', act);
    return true;
  }
  function handle(act, info) { if (emit('act', act, info || {}) === false) return false; return exec(act, info); }

  /* ---------- input: clicks, fields, tabs with arrow keys, Esc, and Tab kept inside a dialog ---------- */
  function wire() {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-t]'); if (!b || !root.contains(b) || b.disabled) return;
      if (b.getAttribute('aria-disabled') === 'true' && b.dataset.t !== 'nav:reports' && b.dataset.t !== 'paycomm' && b.dataset.t !== 'save') return;
      handle(b.dataset.t, { kbd: e.detail === 0, x: e.clientX, y: e.clientY });
    });
    root.addEventListener('change', (e) => {
      const t = e.target; if (!t.dataset || !t.dataset.t) return;
      if (t.type === 'radio') { if (t.checked) handle(t.dataset.t, { kbd: false }); }
      else if (t.type === 'checkbox') { if (handle(t.dataset.t, { checked: t.checked }) === false) t.checked = !t.checked; }
      else if (t.tagName === 'SELECT') { if (handle(t.dataset.t + ':' + t.value, { value: t.value }) === false) render(); }
      else if (t.type === 'date') { handle(t.dataset.t, { value: t.value }); }
      else if (t.type === 'text' || t.type === 'search' || t.tagName === 'TEXTAREA') handle(t.dataset.t, { value: t.value, commit: true });
    });
    root.addEventListener('focusout', e => {
      const t = e.target;
      if (t.type === 'date' && t.dataset.t && t.isConnected && st.f)
        handle(t.dataset.t,{value:t.value,commit:true});
    });
    root.addEventListener('input', (e) => {
      const t = e.target; if (!t.dataset || !t.dataset.t) return;
      if (t.type === 'text' || t.type === 'search' || t.type === 'date' || t.tagName === 'TEXTAREA') handle(t.dataset.t, { value: t.value });
    });
    root.addEventListener('focusin', (e) => { const t = e.target; if (t.dataset && t.dataset.t) emit('focus', t.dataset.t); });
    root.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t.matches && t.matches('[role="tab"]')) {
        const items = Array.from(t.closest('[role="tablist"]').querySelectorAll('[role="tab"]'));
        let j = items.indexOf(t);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (j + 1) % items.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (j - 1 + items.length) % items.length;
        else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = items.length - 1;
        else return;
        e.preventDefault(); const n = items[j]; wantFocus = n.dataset.t; handle(n.dataset.t, { kbd: true });
        const m = root.querySelector(`[data-t="${CSS.escape(n.dataset.t)}"]`); if (m && document.activeElement !== m) focusIn(m);
      }
      if (e.key === 'Enter' && t.matches && t.matches('.dlg-box input[type="text"], .dlg-box input[type="date"]')) { e.preventDefault(); const s = root.querySelector('.dlg-box [data-t="save"], .dlg-box [data-t="slipsave"]'); if (s) s.click(); }
    });
    document.addEventListener('keydown', (e) => {
      if (!st || !st.dlg || cfg.noFocus || cfg.cap) return;
      const a = document.activeElement, inside = root.contains(a);
      if (e.key === 'Escape') {                                           // an open form always has a use for Esc: Cancel
        if (document.querySelector('.ov, .mc, .timecard')) return;            // a lesson card is on top: it handles Esc
        e.preventDefault(); const m = { dep: 'cancel', note: 'notecancel', slip: 'slipcancel', help: 'helpclose' }[st.dlg]; if (m) handle(m, { kbd: true }); return;
      }
      if (e.key === 'Tab' && inside) {
        const box = root.querySelector('.dlg-box'); if (!box) return;
        const fl = Array.from(box.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]')).filter((x) => !x.disabled && x.offsetParent !== null && x.tabIndex >= 0 && !(x.type === 'radio' && !x.checked && box.querySelector(`input[name="${x.name}"]:checked`)));
        if (!fl.length) return;
        const first = fl[0], last = fl[fl.length - 1];
        if (!box.contains(a)) { e.preventDefault(); focusIn(first); }
        else if (e.shiftKey && a.id === 'dlgT') { e.preventDefault(); focusIn(last); }
      }
    });
  }

  /* records for the modes: a copy, so nothing outside can change them by accident */
  function state() {
    const c = (o) => JSON.parse(JSON.stringify(o));
    return { date: st.date, clock: st.clock, rel: st.rel, view: st.view, deal: st.did, tab: st.tab, dlg: st.dlg,
      deals: DEALS.map((d) => ({ id: d.id, prop: d.prop, agent: d.agent, buyers: d.buyers, status: d.status, dep: d.dep, received: received(d.id), chip: depChip(d.id) })),
      deposits: c(st.deps), ledger: ledger(), slips: c(st.slips), notes: c(st.notes), moves: c(st.moves), form: st.f ? c(st.f) : null };
  }

  window.App = {
    IC, DEALS, D, SCN, HOLD, METH, TRUST, esc, money, parseAmt, parseCents, cents, fd, fdl, cfg,
    get st() { return st; },
    mount(el) { root = el; if (!st) reset(); chrome(); wire(); render(); },
    reset, render, go, openDeal, exec, handle, on, toast, announce, state, ledger, shortInfo, validate, reveal, focusIn,
    setClock(s) { st.clock = s; const c = root && root.querySelector('#aClock'); if (c && !cfg.cap) { c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); } render(); },
    setDate(s) { st.date = s; render(); },
    setRelease(r) { st.rel = r === '12.3' ? '12.3' : '12.4'; render(); },
    addMove(m) { const x = { id: 'M-' + st.mno++, seq: ++seq, date: st.date, deal: m.deal, amount: m.amount, kind: m.kind, label: m.label }; st.moves.push(x); if (st.view === 'ledger') render(); emit('moved', x); return x; },
    snapshot: () => JSON.parse(JSON.stringify({ st, seq })),
    restore(s) { const o = JSON.parse(JSON.stringify(s)); st = o.st; seq = o.seq; st.dlg = null; st.f = null; st.err = {}; if (root) { chrome(); render(); } },
    closeDialog() { if (st.dlg) closeDlg(); },
    el: (key) => root && root.querySelector(`[data-t="${CSS.escape(key)}"]`),
    sel: (key) => `#app [data-t="${key}"]`
  };
})();
