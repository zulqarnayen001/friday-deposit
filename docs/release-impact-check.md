# Release impact check

Use this when a release note arrives. Your job is to tell the content developer which training content the release touches. You don't edit anything in this step.

## Read
1. The release note, in full.
2. The content map (`steps.js`): every task step, the screen and control it uses, and where it appears in the video, the course, the help article and the job aid.
3. The script file (`lines.js`), for any line that quotes a label by name.

## Check
- For each change in the release note, find the screens and controls it affects. Match on the control, not on similar wording.
- List every piece of content that shows or names that control: video chapter, coached step, scored check, help step, job aid line, storyboard scene.
- Search the script for the old label text. A renamed button can be quoted in a line that the map doesn't list.
- If a change doesn't match anything in the map, say so. Don't guess.

## Write back
A table with one row per affected piece: what it is, where it is, what changed, and whether it needs a new recording, a text edit or only a new screenshot. Under the table, a count: how many pieces are affected out of how many. Then a list of anything you weren't sure about, with the question you'd ask the product manager.

## Where a person takes over
The content developer confirms the list before any edit starts. If the release changes what a step means, and not only how it looks, stop and flag it: that is a design decision.
