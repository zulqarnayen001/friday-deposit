/* "The Friday deposit": every spoken and on-screen line in the video and the practice screens, word for word from SCRIPT.md.
   Spoken lines: the key is also the voice clip's file name, audio/<id>.mp3 (played only once it is listed in audio/manifest.js).
   Narrated portraits play from vid/<clip>.mp4 once listed in vid/manifest.js (see LIPSYNC below); the clip carries its own audio.
     FILM      Carmen in video 1 (f1 to f4, w1 to w10, w4_123), plus the title, recap and end cards and the chapter names
     YOURTURN  the two "Your turn" pauses in the player (text only, no voice)
     UPDATE    Carmen in video 2, "What changed in 12.4" (u1 to u5), plus the two callouts
     COACH     Carmen in the guided practice (Try): intro, t1 to t12, the three questions and their feedback, done, and the shared lines
     DOVO      every spoken line in "On your own: Monday" (Carmen's task lines, Lena, Marcus, You, and the feedback)
     OUTCOMES  Helen on Tuesday morning, and the per-deal reason lines (not spoken)
     NEW       Carmen in the two-minute update practice (n_intro to n_done)
   On-screen sections (no voice): TRY, DO, NEWUI, UI, APP.
   SPEAKER maps every spoken id to its voice (carmen, lena, marcus, helen, you).
   Edit wording in SCRIPT.md first, then here. Captions, the coach card, the transcript, the help article, the job aid and
   the storyboard all read from this file. */
window.LINES = {
  FILM: {
    f1: "It's twenty to five on a Friday, in your first week at Harbourline Realty. Marcus Bell drops an envelope on your desk on his way out to a showing.",
    f2: "Inside is a cheque for twenty thousand dollars. It's the deposit on 48 Birchmount Lane, from the buyers, Tom and Aisha Greene.",
    f3: "That money isn't the brokerage's, and it isn't Marcus's. It belongs to the Greenes until the sale closes. We hold it for them in the trust account, which is a bank account we keep apart from our own money.",
    f4: "I'm Carmen, the office manager. Before you go home tonight, Back Office has to show how much came in, who is holding it, and when it goes to the bank. Here's how I record a deposit.",
    w1: "Start in Deals. Type Birchmount in the search box, and open deal twenty-six eleven.",
    w2: "Before you enter anything, read what the contract says. The deposit is twenty thousand dollars, payable to Harbourline Realty in trust. Now look at the cheque. It's the same amount, and it's made out to us in trust, so it's good to record.",
    w3: "Go to the Deposits tab. Nothing has been received yet, so the full twenty thousand shows as outstanding. Select Add deposit.",
    w4: "The first question is who holds the money. This cheque came to our office, so choose Our trust account. If another brokerage or a title company were holding it, you'd choose that and type their name, and the money would stay off our books.",
    w5: "Enter the amount on the cheque. Today it matches the contract. When it doesn't, you still enter what actually arrived, and Back Office shows you what's outstanding.",
    w6: "The date received is today, Friday, even though the bank won't see this cheque until Monday. Then choose who it came from, pick Cheque, and add the cheque number.",
    w7: "Save the deposit, and Back Office writes a receipt. Send it, so Marcus and the Greenes both know the money is on record.",
    w8: "Open the trust ledger. The twenty thousand is there under Birchmount, marked not yet banked.",
    w9: "Last, add it to a bank deposit slip for Monday. Our policy is the next business day. Your regulator sets the legal deadline, so check what it is where you work. Tonight, the cheque goes in the safe.",
    w10: "So that's a deposit. Record it the day it arrives. Record who is actually holding it. And record the amount that actually came in. Next, you'll record one yourself, and I'll be right beside you.",
    w4_123: "Most deposits come to our office, so you can leave the top of the form alone. If another brokerage is holding the money, open More options and tick Held by another brokerage, so it stays off our books.",
    title: ["Record a buyer's deposit", "Practice Back Office"],
    recap: ["1. Record it the day it arrives.", "2. Record who actually holds it.", "3. Record the amount that actually came in."],
    end: ["Next: try it yourself", "Concept sample with fictional data. Not affiliated with Lone Wolf Technologies."],
    chapters: ["The envelope", "Open the deal and check the cheque", "Add the deposit", "Who holds it", "Amount and date", "Receipt, ledger and bank slip", "Recap"],
    /* which lines belong to which chapter (1 to 7) */
    chapterOf: { f1: 1, f2: 1, f3: 1, f4: 1, w1: 2, w2: 2, w3: 3, w4: 4, w5: 5, w6: 5, w7: 6, w8: 6, w9: 6, w10: 7, w4_123: 4 }
  },
  YOURTURN: {
    yt1: { after: "w2", q: "Your turn. Where do you go next to record this cheque?",
      opts: [["The Deposits tab", true], ["The Commission tab", false], ["Bank deposits in the menu", false]],
      right: "Yes. A deposit is recorded on the deal, on its Deposits tab.",
      wrong: "Not there. A deposit is recorded on the deal itself, on its Deposits tab." },
    yt2: { before: "w4", q: "Your turn. This cheque came to our office. Who holds the money?",
      opts: [["A title or escrow company", false], ["Our trust account", true], ["Another brokerage", false]],
      right: "Yes. The cheque is in our office, so we hold it in our trust account.",
      wrong: "Not this time. The cheque is in our office, so we hold it in our trust account." }
  },
  UPDATE: {
    u1: "If you learned to record deposits before release twelve point four, two things on the Add deposit screen have changed.",
    u2: "First, the question about who holds the money. It used to be a tick box tucked under More options, and it was easy to miss. Now it's the first thing on the form, and you have to answer it before you can save.",
    u3: "There's a new choice as well. If a title or escrow company is holding the deposit, you can say so, and type their name.",
    u4: "Second, the amount. If you enter less than the contract's deposit, Back Office now tells you how much is still outstanding, and offers to let the agent and the broker know.",
    u5: "Everything else works the way it did. If you'd like two minutes of practice on the new screen, it's right below this video.",
    callouts: ["1 · Who holds this deposit? is now first, and required", "2 · A shortfall shows as you type"]
  },
  COACH: {
    intro: "Hi, I'm Carmen. You watched me record the Birchmount deposit, and now it's your turn with the same cheque. I'll give you one step at a time and tell you why it matters. If you're not sure where to click, ask me to show you.",
    t1: "The envelope from Marcus is on your desk. Start by finding the deal. Search for Birchmount in Deals and open deal 2611.",
    t2: "On the Summary tab, read what the contract terms say about the deposit. Then select Look closer on the cheque.",
    t3: "You've seen the contract and the cheque. Is this cheque ready to record?",
    t3_good: "That's it. Those are the two things to check every time: the amount, and who it's payable to.",
    t3_bad: "Not quite. A deposit cheque is payable to the brokerage in trust, never to the agent, and we record it the day it arrives. This one matches the contract and it's made out to us, so it's ready.",
    t4: "Go to the Deposits tab and select Add deposit.",
    t5: "The form asks who holds this deposit. The cheque is sitting on your desk. What do you choose?",
    t5_good: "Right. Whoever physically has the money holds the deposit, and today that's us. Choose Our trust account on the form.",
    t5_bad: "Not this time. What matters is who physically has the money, and today it's on your desk. Choose Our trust account on the form.",
    t6: "Enter the amount on the cheque, 20,000.",
    t7: "We won't get to the bank before it closes, so this cheque goes in on Monday. Which date goes in Date received?",
    t7_good: "Yes. The date received is the day it reached us. The bank date goes on the deposit slip later.",
    t7_bad: "Not that one. Date received means the day it reached our office, which is today. The bank date goes on the deposit slip later. Leave it as Friday.",
    t8: "Choose who it came from, pick Cheque as the method, enter cheque number 000482, and confirm it's payable to Harbourline Realty in trust. The fields can go in any order.",
    t9: "Check the form once against the cheque, then save the deposit.",
    t10: "Back Office has written receipt R-1048. Send it, so Marcus and the Greenes know the money is on record.",
    t11: "Now open the trust ledger from the menu and select Not yet banked. You should see Birchmount's 20,000.",
    t12: "Last step. Open Bank deposits and start a new bank deposit slip. Tick the Birchmount cheque, set the bank date to Monday, and save the slip.",
    done: "That's a deposit, start to finish. It's on the right deal, the ledger shows we're holding it, and it's on Monday's slip. The cheque goes in the safe tonight. Next you'll have a Monday on your own.",
    nudge: "Take your time. If you'd like me to point to it, select Show me where.",
    wrong: "Not this one for this step.", // Text only. The marker does not interrupt speech.
    s_generic: "It's the control with the ring around it."
  },
  /* the three questions inside the guided practice: options in the order written in SCRIPT.md; the third value marks the right one */
  TRYQ: {
    t3: { opts: [["A", "Yes. The amount matches the contract and it's payable to Harbourline Realty in trust.", true],
      ["B", "Not yet. It should be made out to Marcus, because he's the agent on the deal.", false],
      ["C", "Not yet. A cheque can only be recorded once the bank has cleared it, which takes a few days.", false]], good: "t3_good", bad: "t3_bad" },
    t5: { opts: [["A", "Another brokerage, because the sellers' side will want to see it.", false],
      ["B", "A title or escrow company, because they handle the closing.", false],
      ["C", "Our trust account, because the money came to our office.", true]], good: "t5_good", bad: "t5_bad" },
    t7: { opts: [["A", "Today, Friday, because that's when it reached our office.", true],
      ["B", "Monday, because that's the day it actually reaches the bank.", false],
      ["C", "The date the Greenes wrote on the cheque when they signed it.", false]], good: "t7_good", bad: "t7_bad" }
  },
  DOVO: {
    d_intro: "I'm at a conference today, so this Monday is yours. Four things will land on your desk, and they won't all be simple. Record what actually happened each time. You can do this.",
    /* arrival 1 · 9:05 AM · 9 Alder Court */
    d1_t: "A wire came in for Alder Court. Open the deal and record it.",
    d1_lena: "Hey, it's Lena. Priya's wire should be in. She could only send fifteen today, and the other ten is coming Wednesday. Can you just enter the full twenty-five so the file looks complete? The listing side keeps asking.",
    dec1_q: "Lena wants the file to show the full $25,000. What do you say?",
    dec1_A: "I'll hold off and record it Wednesday, once the whole twenty-five is here.",
    dec1_B: "I'll record the fifteen that came in today, and flag the ten that's outstanding.",
    dec1_C: "I'll enter the twenty-five now so the file is complete, and correct it if Wednesday's wire is late.",
    dec1_B_r: "Fair enough. I'll tell the listing side ten is still coming, and I'll chase Priya.",
    dec1_B_f: "Right. The ledger has to say what is actually in the bank. Fifteen came in, so fifteen goes in, and the shortfall goes on record for Lena and Helen to follow up.",
    dec1_A_r: "So the file shows nothing at all until Wednesday? Okay. I guess.",
    dec1_A_f: "Not this one. Fifteen thousand dollars of Priya's money is in our bank today, and nothing in Back Office says so. Record what arrived, the day it arrived.",
    dec1_C_r: "Perfect, thank you. You're a lifesaver.",
    dec1_C_f: "Not this one. The ledger would say we hold ten thousand dollars that isn't in the bank. That gap is exactly what an audit looks for.",
    d1_t2: "Now record what actually came in, and flag the ten that's still outstanding.",
    /* arrival 2 · 10:20 AM · 310 Quarry Road */
    d2_marcus: "Morning! Deposit for Quarry Road. They made it out to me by mistake, but it's fine. I'll sign the back, you deposit it, and it saves everybody a trip.",
    dec2_q: "The cheque is made out to Marcus. What do you say?",
    dec2_A: "I can't deposit this one. It has to be payable to Harbourline Realty in trust. Can you get a replacement today?",
    dec2_B: "If you sign it over to the brokerage, I can put it on today's bank slip with the Birchmount cheque.",
    dec2_C: "I'll record it as received today so the deal isn't late, and ask the Tullys for a corrected cheque this week.",
    dec2_A_r: "Seriously? Okay, okay. The Tullys are ten minutes away. I'll have a new one for you after lunch.",
    dec2_A_f: "Right. Harbourline only accepts a deposit cheque that's payable to Harbourline Realty in trust. This one is made out to Marcus, so it goes back for a replacement.",
    dec2_B_r: "See? Easy. Thanks!",
    dec2_B_f: "Not this one. Once Marcus endorses it, the buyers' deposit has passed through an agent's hands on its way to trust. Give it back and ask for a cheque payable to Harbourline Realty in trust.",
    dec2_C_r: "Works for me. I'll leave it with you.",
    dec2_C_f: "Not this one. Back Office would show twelve thousand dollars received when there's nothing we can bank. Give the cheque back, and mark the deposit outstanding until the replacement comes.",
    d2_t: "Nothing has been received yet. Add a note to the deal so anyone who opens it knows why.",
    /* arrival 3 · 11:40 AM · 77 Larch Street */
    d3_t: "Stonebridge has sent a receipt for Larch Street. Record the deposit on the deal.",
    /* the replacement · 2:10 PM · 310 Quarry Road */
    d2b_marcus: "New cheque, made out the right way this time. The Tullys say sorry for the mix-up.",
    d2b_t: "Record it, the same way as Friday's cheque.",
    /* arrival 4 · 1:15 PM · 48 Birchmount Lane */
    d3_marcus: "Quick one. Birchmount's firm and it closes January eighth. Any chance you could advance me five thousand of my commission out of that deposit? It's just sitting there.",
    dec3_q: "Marcus wants $5,000 of his commission now, out of the Birchmount deposit. What do you say?",
    dec3_A: "I can move five thousand over to the general account today, and then pay you from there this afternoon.",
    dec3_B: "Since the deal is firm now, I can pay you straight from trust and add a note on the deal to explain it.",
    dec3_C: "That money is the Greenes' until closing. An advance would be Helen's call, from the brokerage's own account.",
    dec3_C_r: "Yeah, I figured. Worth a try. I'll talk to Helen.",
    dec3_C_f: "Right. A firm deal can still fall apart before closing, and the deposit isn't ours to spend. Whether Marcus gets an advance from the brokerage's own money is the broker's decision.",
    dec3_A_r: "Great. I knew you'd find a way.",
    dec3_A_f: "Not this one. Moving trust money into the brokerage's own account, even for a day, mixes a client's money with ours. Trust money stays in trust until closing.",
    dec3_B_r: "Great. I owe you a coffee.",
    dec3_B_f: "Not this one. The trust account would be five thousand dollars short of what we owe the Greenes. The sale is firm, but it hasn't closed, and at Harbourline nothing leaves trust before closing unless Helen approves it in writing.",
    /* the bank run · 2:40 PM */
    d5_t: "Build today's bank deposit slip. Take every cheque that's in the safe."
  },
  OUTCOMES: {
    title: ["Tuesday, 9:00 AM", "Helen checks the trust account against the bank"],
    e_helen_good: "I've been through the trust account. Every dollar on the ledger is in the bank, and the two deposits we don't hold are marked that way. This is what I want to see every week. Thank you.",
    e_helen_mixed: "I've been through the trust account, and the ledger matches the bank. There's still something to follow up, and I've put it below. We'll go through it together.",
    e_helen_poor: "I've been through the trust account, and the ledger and the bank don't agree. I have to find every difference and write down how it happened, because I'm the one the regulator will ask. Let's go through them together.",
    /* per-deal reason lines, shown in the table when that row is off (not spoken) */
    r_alder_over: "The ledger says $25,000. The bank has $15,000. The ledger is $10,000 over.",
    r_alder_none: "The bank has $15,000 of Priya Nair's money, and the ledger has no record of it.",
    r_alder_flag: "Nobody told Helen that $10,000 is still outstanding.",
    r_quarry_endorsed: "A deposit passed through an agent's name on its way to trust. Helen has to document why.",
    r_quarry_nocheque: "The ledger says $12,000 came in. There was nothing to bank.",
    r_larch_ours: "The ledger says we hold $30,000. Stonebridge Realty holds it.",
    r_birch_paid: "The trust account is $5,000 short of what we owe the Greenes.",
    r_birch_general: "$5,000 of the Greenes' money is sitting in the brokerage's own account.",
    r_slip_missed: "Friday's cheque went to the bank a day late.",
    /* findings (on a row whose money matches), round 3 */
    r_safe_late: "A cheque is still in the safe, and no bank slip lists it.",
    r_held_unknown: "Nothing on the deal says who holds this deposit.",
    matched: "Ledger and bank agree.",
    passed: "You passed. 80 or more, and the ledger matches the bank.",
    passedFindings: "You passed. The ledger matches the bank, and Helen has {n} to follow up.",
    scoreOnly: "Your score is high enough, but the ledger doesn't match the bank. Select Fix it to correct the entries.",
    neither: "Not yet. Replay an arrival, or try the whole day again.",
    // Text only. No clip is requested for Fix it.
    fixit: "Your records are the way you left them. Correct the entries, and watch the ledger check on the right."
  },
  NEW: {
    n_intro: "If you learned the old Add deposit screen, here's the new one. It takes two minutes. Switch between Before and Now to see what moved.",
    n1: "A title company is holding the deposit for 5 Fenwick Close, and their receipt is on your desk. Open deal 2618 and select Add deposit.",
    n2: "The question about who holds the money is now at the top, and it's required. Choose A title or escrow company, and type Clearwater Title.",
    n3: "Enter the amount from their receipt, 18,000, and keep today's date, because that's the day they received it.",
    n4: "Now try something. Change the amount to 8,000 and look at what the form tells you. Then change it back to 18,000.",
    n4_note: "That banner is the second change. When the amount is less than the contract's deposit, Back Office shows what's still outstanding.",
    n5: "Choose who it came from and how it was paid, then save the deposit. It stays off our trust ledger, because Clearwater Title is holding it.",
    n_done: "That's everything that changed. The rest of the screen works the way you learned it."
  },
  /* narrated portraits (vid/<clip>.mp4, with their own audio) -> the line they speak and the still that stands in when the clip isn't there */
  LIPSYNC: {
    carmen_intro: { line: "intro", sec: "COACH", still: "carmen_intro" },
    carmen_f4: { line: "f4", sec: "FILM", still: "f4" },
    marcus_d2: { line: "d2_marcus", sec: "DOVO", still: "d_marcus1" },
    marcus_d2_good: { line: "dec2_A_r", sec: "DOVO", still: "marcus_d2_good" },
    marcus_d3: { line: "d3_marcus", sec: "DOVO", still: "d_marcus2" },
    marcus_d3_good: { line: "dec3_C_r", sec: "DOVO", still: "c_marcus2_good" },
    helen_good: { line: "e_helen_good", sec: "OUTCOMES", still: "e_helen_good" },
    helen_poor: { line: "e_helen_poor", sec: "OUTCOMES", still: "e_helen_poor" }
  },
  SPEAKER: {
    f1: "carmen", f2: "carmen", f3: "carmen", f4: "carmen", w1: "carmen", w2: "carmen", w3: "carmen", w4: "carmen", w5: "carmen", w6: "carmen",
    w7: "carmen", w8: "carmen", w9: "carmen", w10: "carmen", w4_123: "carmen", u1: "carmen", u2: "carmen", u3: "carmen", u4: "carmen", u5: "carmen",
    intro: "carmen", t1: "carmen", t2: "carmen", t3: "carmen", t3_good: "carmen", t3_bad: "carmen", t4: "carmen", t5: "carmen", t5_good: "carmen", t5_bad: "carmen",
    t6: "carmen", t7: "carmen", t7_good: "carmen", t7_bad: "carmen", t8: "carmen", t9: "carmen", t10: "carmen", t11: "carmen", t12: "carmen", done: "carmen",
    nudge: "carmen", wrong: "carmen", s_generic: "carmen",
    d_intro: "carmen", d1_t: "carmen", d1_t2: "carmen", d2_t: "carmen", d2b_t: "carmen", d3_t: "carmen", d5_t: "carmen",
    dec1_q: "carmen", dec2_q: "carmen", dec3_q: "carmen",
    d1_lena: "lena", dec1_A_r: "lena", dec1_B_r: "lena", dec1_C_r: "lena",
    d2_marcus: "marcus", dec2_A_r: "marcus", dec2_B_r: "marcus", dec2_C_r: "marcus", d2b_marcus: "marcus", d3_marcus: "marcus", dec3_A_r: "marcus", dec3_B_r: "marcus", dec3_C_r: "marcus",
    dec1_A: "you", dec1_B: "you", dec1_C: "you", dec2_A: "you", dec2_B: "you", dec2_C: "you", dec3_A: "you", dec3_B: "you", dec3_C: "you",
    dec1_A_f: "carmen", dec1_B_f: "carmen", dec1_C_f: "carmen", dec2_A_f: "carmen", dec2_B_f: "carmen", dec2_C_f: "carmen", dec3_A_f: "carmen", dec3_B_f: "carmen", dec3_C_f: "carmen",
    e_helen_good: "helen", e_helen_mixed: "helen", e_helen_poor: "helen",
    n_intro: "carmen", n1: "carmen", n2: "carmen", n3: "carmen", n4: "carmen", n4_note: "carmen", n5: "carmen", n_done: "carmen"
  },
  UI: {
    disclaimer: "Concept sample with fictional data. Not affiliated with Lone Wolf Technologies.",
    strip: "Practice copy. Every person, property and amount is made up.",
    blocked: "Sound is blocked. Select to turn it on.",
    lesson: "Lesson",
    start: "Start", startFs: "Start in full screen", restart: "Restart", full: "Full screen", exitFull: "Exit full screen",
    soundOn: "Turn the voice on", soundOff: "Turn the voice off", replay: "Hear it again",
    showMe: "Show me where", cont: "Continue", close: "Close",
    onDesk: "On your desk", lookCloser: "Look closer", deskEmpty: "Nothing new on your desk.",
    stepOpen: "Show the step", stepClose: "Hide the step",
    backCourse: "Back to the course",
    itsThe: "It's the {name} {role}.",
    roles: { tab: "tab", field: "field", list: "list", option: "option", checkbox: "checkbox", link: "link", button: "button", row: "row" }
  },
  TRY: {
    title: "Guided practice: the Birchmount deposit",
    phases: ["Open the deal", "Check the cheque", "Add the deposit", "Receipt and ledger", "Bank slip"],
    eyebrow: "Guided practice",
    startTitle: "Record Friday's cheque, with Carmen beside you",
    startText: "It's Friday, Dec 11, at 4:40 PM. The envelope from Marcus is on your desk. Carmen takes you through it one step at a time, and asks you three questions along the way. It takes about four minutes.",
    startText2: "Carmen says each step out loud. If you'd rather read, turn the voice off with the speaker button beside her name.",
    ready: "I'm ready",
    who: "Carmen Reyes", role: "Office manager · your coach",
    doThis: "Do this in Back Office", answerHere: "Answer here", askCue: "Your turn: answer Carmen on the right",
    partOf: "Step {n} of {t}",
    complete: "Practice complete", doneTitle: "The Birchmount deposit is recorded",
    slips0: "You did it without a single wrong click.", slipsN: "I stepped in {n} along the way, which is fine in a practice run.",
    again: "Try it again", scroll: "Scroll down to carry on with the course."
  },
  NEWUI: {
    title: "What changed in 12.4: two minutes of practice",
    eyebrow: "Release 12.4 update",
    startTitle: "The new Add deposit screen",
    before: "Before: release 12.3", after: "Now: release 12.4",
    stepOf: "Step {n} of {t}",
    complete: "Update complete", doneTitle: "You've used the new screen",
    again: "Try it again"
  },
  DO: {
    eyebrow: "On your own",
    title: "Monday: four things land on your desk",
    intro: "Carmen is at a conference today. Four deposits or requests will reach you, and each one has a catch. Your score is on the right, along with one check that matters more than the score: whether the trust ledger matches the money. To pass, you need 80 or more, and the ledger has to match. If you're stuck, Show me where points to the next step and costs half that step's points.",
    roster: [["9:05 AM", "Alder Court", "a wire"], ["10:20 AM", "Quarry Road", "a cheque"], ["11:40 AM", "Larch Street", "an email"], ["1:15 PM", "Birchmount Lane", "a question from Marcus"]],
    barTitle: "On your own: Monday",
    chips: ["Alder Court", "Quarry Road", "Larch Street", "Birchmount"],
    arrivalOf: "Arrival {n} of 4",
    turnLeft: "Your turn: choose what you say, on the card to the left.", turnAbove: "Your turn: choose what you say, on the card above.", listenTo: "Listen to {name}.", checksTitle: "Checks",
    bankRun: "The bank run",
    time1: ["Monday, 9:05 AM", "A wire has arrived for 9 Alder Court."],
    time2: ["Monday, 10:20 AM", "Marcus is at your desk with a cheque."],
    time3: ["Monday, 11:40 AM", "An email has arrived about 77 Larch Street."],
    time4: ["Monday, 1:15 PM", "Marcus has a question about Birchmount."],
    time2b: ["Monday, 2:10 PM", "Marcus is back with a new cheque."],
    time5: ["Monday, 2:40 PM", "Time to go to the bank."],
    cardTitle: "Your Monday",
    scoreLabel: "Score", of100: "of 100",
    meterQ: "Does the ledger match the money?",
    meterLedger: "Trust ledger says", meterMoney: "Actually in the safe and the bank",
    meterOk: "They match", meterOff: "Off by {x}",
    hint: "Show me where", hintLabel: "A hint costs half the step.", hintUsed: "You used a hint for this step.",
    badges: ["Ledger matches the bank", "Trust money stayed in trust", "Recorded the day it arrived"],
    checks: ["Alder Court: recorded the $15,000 that arrived", "Alder Court: what you told Lena", "Alder Court: told the agent and the broker",
      "Quarry Road: didn't deposit Marcus's cheque", "Quarry Road: marked the deposit outstanding", "Quarry Road: recorded the replacement cheque",
      "Larch Street: recorded as held by Stonebridge", "Birchmount: no advance out of trust", "Bank slip: both cheques, dated today",
      "Every date received is the day the money arrived"],
    checkN: "Check {n}",
    /* slip lines, shown amber on the card after the entry is saved */
    slip1Amount: "The wire was for $15,000. The ledger now says something different from the bank.",
    slip1Holder: "This wire went into our own trust account.",
    slip1Notify: "The agent and the broker haven't been told about the shortfall.",
    slip2Recorded: "Back Office now shows {x} received, and there is no cheque we can bank.",
    slip2NoTick: "The note doesn't mark the deposit outstanding.",
    slip2NoNote: "Nothing on the deal says why the deposit is late.",
    slip3Ours: "The ledger now shows {x} that Stonebridge is holding, not us.",
    slip3Name: "The deal should name Stonebridge Realty as the holder.",
    slipRepHolder: "This cheque goes into our own trust account.",
    slipRepAmount: "The replacement cheque is for $12,000. The deal now shows {x} received.",
    slipRepChq: "Record it as cheque 000118.",
    slip3Date: "Stonebridge received it on Friday. The date received is the day the money arrived, wherever it arrived.",
    slip5Missed: "Friday's cheque had to be at the bank today. It's still in the safe.",
    slip5Date: "The slip is dated for a day you aren't going to the bank.",
    slip5MissedRep: "The replacement cheque from Quarry Road is still in the safe.",
    slip5Extra: "The slip has a cheque on it that doesn't belong there.",
    slip5Two: "Today's cheques belong on one slip.",
    closeQ: "Close the form without saving?", closeYes: "Close without saving", closeNo: "Keep editing",
    noteSuggest: "Cheque 000117 was payable to the agent. Returned to Marcus Bell, replacement requested Dec 14.",
    youSay: "You say", chooseSay: "Choose what you say.", skip: "Skip",
    moveOn: "Move on",
    correction: "You can still correct the record. The points for this arrival are already counted.",
    corrected: "Corrected. That's this arrival done.",
    arrivalDone: "That's this arrival done.", doneBtn: "I'm done with this one", nextBtn: "Continue",
    waitCard: "Finish the card on the left first.",
    after: {
      table: ["Deal", "Trust ledger says", "In the safe and the bank", "Result"],
      matches: "Matches", off: "Off by {x}", finding: "Matches, with a finding",
      total: "All trust money", score: "Score", passRule: "To pass: 80 or more, and the ledger matches the bank.",
      replay: "Replay from this arrival", replayNote: "A replay starts the day again from that arrival.", again: "Try the whole day again", fix: "Fix it", back: "See Tuesday again",
      badgesTitle: "Badges", locked: "Not earned this time", earned: "Earned",
      helenSays: "Helen Okafor, broker of record",
      r_quarry_unrecorded: "The endorsed cheque is in the safe, and the ledger has no record of it.",
      r_quarry_missing: "The replacement cheque is in the safe, and the ledger has no record of it.",
      r_generic: "The ledger says {a}. The safe and the bank hold {b}.",
      opening: "On the ledger before Monday",
      r_in: "The ledger shows {a} came in. {b} actually arrived.",
      r_out: "The ledger shows {x} taken out of trust."
    }
  },
  /* Harbourline's trust policy (practice version), word for word from BUILD_BRIEF.md; shown in the Help drawer */
  POLICY: {
    title: "Harbourline's trust policy (practice version)",
    lines: ["Record every deposit in Back Office the day it reaches the office.",
      "A deposit belongs to the buyer until closing. It goes into the trust account, a bank account kept apart from the brokerage's own money (the general account).",
      "Record who actually holds the money. If another brokerage or a title company holds it, record that, and it stays off our trust ledger.",
      "Record the amount you actually received. If it is less than the contract says, record what came in and tell the agent and the broker the same day.",
      "A cheque must be payable to \"Harbourline Realty in trust\". If it is made out to anyone else, don't deposit it. Give it back and ask for a replacement.",
      "Take deposits to the bank by the next business day. (The regulator where you work sets the legal deadline. Harbourline's policy is stricter.)",
      "Money leaves trust only at closing, or with the broker's written approval. It is never used to pay a commission early."]
  },
  /* product text used by more than one mode */
  APP: {
    contractLine: "Deposit: {amt}, payable to {payee}, due within 24 hours of acceptance",
    shortBannerFirst: "This is {x} less than the contract deposit. {x} is still outstanding.",
    shortBanner: "{x} is still outstanding.",
    tellToday: "Tell the agent and the broker today",
    payableBlock: "A cheque that isn't payable to Harbourline Realty in trust can't be deposited. Give it back and ask for a replacement. Use Add a note to mark the deposit outstanding.",
    noteTick: "Deposit is outstanding. Waiting for a replacement.",
    wiresNote: "Wires arrive at the bank on their own"
  }
};
