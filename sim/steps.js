/* The canonical step list for "Record a buyer's deposit" in Practice Back Office 12.4.
   One source: the help article steps, the job aid, the storyboard, the content map on current.html and the video's step labels
   all read this file, and the practice modes use the same data-t hooks. Wording of spoken lines lives in lines.js.
   Fields, per step:
     id       stable key
     n        help article step number (1 to 8)
     label    the short step name
     control  the exact control name(s) in Back Office, as they appear on screen (shown in bold in the help article)
     t        the data-t hook of the step's main control; ts = every control the step touches (for rings, zooms and crops)
     screen   where the control lives
     still    the capture still that shows the step (video/stills/<still>.png, with boxes in video/stills/rects.json)
     rel      the release the step last changed in ("12.4" = changed by release 12.4; null = unchanged since the course was made)
     decision the judgment behind the step (task analysis)
     chapter  video 1 chapter number(s) (1 to 7, names in lines.js FILM.chapters)
     film     video 1 narration ids; coach = guided practice steps (lines.js COACH); checks = "On your own" checks (1 to 10)
     jobaid   the job aid line the step sits on (1 to 4)
     scene    storyboard scene ids that show it */
window.STEPS = [
  { id: "open", n: 1, label: "Open the deal", control: ["Deals", "Search", "the deal row"], t: "search", ts: ["nav:deals", "search", "deal:2611"],
    screen: "Deals", still: "deals_search", rel: null,
    decision: "Find the deal by its address or number, and check it's the right one before you record anything.",
    chapter: [2], film: ["w1"], coach: ["t1"], checks: [], jobaid: 1, scene: ["W1", "T1"] },
  { id: "check", n: 2, label: "Check the cheque against the contract", control: ["Summary", "Contract terms", "Deposits", "Add deposit"], t: "tab:summary", ts: ["tab:summary", "terms", "tab:deposits", "adddep"],
    screen: "Deal record · Summary and Deposits", still: "deal_summary", rel: null,
    decision: "The amount and the payee on the cheque must match the contract. A cheque payable to anyone but Harbourline Realty in trust goes back.",
    chapter: [2, 3], film: ["w2", "w3"], coach: ["t2", "t3", "t4"], checks: [4], jobaid: 1, scene: ["W2", "W3", "T2", "T3", "T4", "D2"] },
  { id: "holder", n: 3, label: "Choose who holds the deposit", control: ["Who holds this deposit?", "Our trust account", "Another brokerage", "A title or escrow company", "Name"], t: "holder:ours", ts: ["holder:ours", "holder:brokerage", "holder:title", "hname"],
    screen: "Add deposit", still: "dlg_holder", rel: "12.4",
    decision: "Choose the company that actually has the money. If another brokerage or a title company holds it, name them, and it stays off our trust ledger.",
    chapter: [4], film: ["w4"], coach: ["t5"], checks: [7], jobaid: 2, scene: ["W4", "T5", "D3", "N2"] },
  { id: "amount", n: 4, label: "Enter the amount received", control: ["Amount received", "Tell the agent and the broker today"], t: "amount", ts: ["amount", "notify"],
    screen: "Add deposit", still: "dlg_amount", rel: "12.4",
    decision: "Enter what actually arrived, even when it's less than the contract says. If it's short, tell the agent and the broker the same day.",
    chapter: [5], film: ["w5"], coach: ["t6"], checks: [1, 3], jobaid: 2, scene: ["W5", "T6", "D1", "N3", "N4"] },
  { id: "details", n: 5, label: "Add the date, who it came from and the cheque details", control: ["Date received", "Received from", "Method", "Cheque number", "Payable to"], t: "date", ts: ["date", "from", "method", "chq", "payable"],
    screen: "Add deposit", still: "dlg_filled", rel: null,
    decision: "Date received is the day the money reached whoever holds it. The bank date goes on the deposit slip.",
    chapter: [5], film: ["w6"], coach: ["t7", "t8"], checks: [6, 10], jobaid: 2, scene: ["W6", "T7", "T8"] },
  { id: "receipt", n: 6, label: "Save the deposit and send the receipt", control: ["Save deposit", "Send receipt"], t: "save", ts: ["save", "sendrcpt:R-1048"],
    screen: "Add deposit, then Deal record · Deposits", still: "deposit_saved", rel: null,
    decision: "Send the receipt the same day, so the agent and the buyers know the money is on record.",
    chapter: [6], film: ["w7"], coach: ["t9", "t10"], checks: [], jobaid: 3, scene: ["W7", "T9", "T10"] },
  { id: "ledger", n: 7, label: "Check the trust ledger", control: ["Trust ledger", "Not yet banked"], t: "nav:ledger", ts: ["nav:ledger", "ledfilter"],
    screen: "Trust ledger", still: "ledger", rel: null,
    decision: "The trust ledger shows only money in our trust account. If it doesn't match the money in the safe and the bank, find out why today.",
    chapter: [6], film: ["w8"], coach: ["t11"], checks: [8], jobaid: 4, scene: ["W8", "T11", "D4"] },
  { id: "slip", n: 8, label: "Add the cheque to a bank deposit slip", control: ["Bank deposits", "New bank deposit slip", "Take to the bank on", "Save slip"], t: "newslip", ts: ["nav:bank", "newslip", "slipitem:R-1048", "slipdate", "slipsave"],
    screen: "Bank deposits", still: "slip_dialog", rel: null,
    decision: "Every cheque in the safe goes to the bank by the next business day. Wires arrive at the bank on their own.",
    chapter: [6], film: ["w9"], coach: ["t12"], checks: [9], jobaid: 4, scene: ["W9", "T12", "D5"] }
];

/* The job aid's four lines (steps on the right of the page), by number. */
window.STEPS_JOBAID = {
  1: "Open the deal and check the cheque against the contract: the amount, and who it's payable to.",
  2: "Add the deposit: who holds it, the amount that actually arrived, and the day it arrived.",
  3: "Save it and send the receipt.",
  4: "Check the trust ledger, and put every cheque in the safe on the next bank deposit slip."
};

/* The step labels the video shows lower left ("Step 3 of 6 · Add the deposit"), one per walkthrough chapter (chapters 2 to 6). */
window.STEPS_VIDEO = ["Open the deal", "Check the cheque", "Add the deposit", "Who holds it", "Amount and date", "Receipt, ledger and bank slip"];

/* What release 12.4 touched (the content map on current.html lights these cells). */
window.STEPS_RELEASE = {
  "12.4": {
    screen: "Add deposit",
    changes: ["Who holds this deposit? is now the first question on the form, it's required, and it has a new choice: A title or escrow company.",
      "When the amount is less than the contract deposit, a banner shows what's still outstanding and offers Tell the agent and the broker today."],
    steps: ["holder", "amount"], chapters: [4], coach: ["t5"], checks: [1, 3, 7], help: [3, 4], jobaid: [2],
    stills: { before: ["dlg_123_empty", "dlg_123_more", "ch4_123_empty", "ch4_123_more"], after: ["dlg_124_empty", "dlg_124_other", "dlg_124_short", "dlg_empty", "dlg_holder"] }
  }
};
