# Scorecard: the night of 27 December 2026

The bars are from the night's plan and are never moved. "Before" was measured on the production build of commit a9b3546 with AI and data off, before any repair. "After" is filled in at the end.

**Who judged:** an AI in every line. No person tested this. The speed numbers are one computer with a slowed processor and a slowed network (Chrome: processor 4 times slower, slow 4G, the middle one of 5 tries), not real visitors.

| What | Bar | Before | After | How it is measured |
| - | - | - | - | - |
| Big or stopping problems (3 and 4) | 0 after the second walk | 21 open (four 4s, seventeen 3s) after the first walk and the first measurements | | docs/rounds/PF-103-issues.md |
| Accessibility scan (axe), every page and state, light and dark, phone and computer | 0 findings | 0 findings in 68 scans | | scripts/night-measure.ts |
| Everything works with the keyboard alone | yes | every page reached; not every action was tried by keyboard | | scripts/night-hand.ts |
| Focus visible and never hidden | yes | no hidden or unseen focus found | | scripts/night-hand.ts |
| Reading order is the order on screen | yes | no: the focus jumps back up inside the lead panel | | scripts/night-hand.ts |
| Text at 200% | nothing cut or sticking out | no: the first page sticks out 28 px on a phone, Leads 24 px on a computer | | scripts/night-hand.ts |
| Things to press at least 24 px (main ones 44 px on a phone) | yes | no: lead names 20 px, the row box in Saved lists 16 px | | scripts/night-measure.ts |
| Less motion when asked for | yes | yes | | scripts/night-hand.ts |
| Widths 320, 390, 768, 1280, 1920 | nothing sticks out, overlaps or leaves a large hole | nothing sticks out; words break apart in Saved lists on a phone; blank areas on Find leads and Import | | scripts/night-measure.ts, the walk pictures |
| Largest content visible, slow phone | at most 2.5 s | 1.5 to 2.1 s; Saved lists 3.6 s | | scripts/night-measure.ts |
| Layout jumps | at most 0.1 | at most 0.048 | | scripts/night-measure.ts |
| Slowest reaction to a press | at most 200 ms | at most 48 ms | | scripts/night-measure.ts |
| Console errors or warnings on any walk | 0 | 0 | | scripts/night-measure.ts |
| Empty, loading, slow, failed, offline, too much, not found: a sentence and a next step, each with a picture | all | not measured as a whole before (PF-104 looks) | | scripts/night-break.ts |
| Security headers (content policy, no framing, no sniffing, referrer), with a test | all yes | none of them | | scripts/night-measure.ts |
| Limits on size and number of requests, with a test | all yes | no size limit; number limits only for wrong access codes and live calls | | tests |
| No key in the browser's files, with a test | yes | no test of the built files | | tests |
| Text from strangers never shown as HTML, with a test | yes | React escapes it; no test that says so | | tests |
| Title and description of every page, shared-link picture, icon, useful 404 | all yes | titles yes; one description for every page; picture, icon and 404 present | | scripts/night-measure.ts |
| Privacy page says what really leaves the device | the same | no request left to another host; the page names buttons by other words than the screen; drafting for an imported lead sends the lead even with no code | | the walks, watched network |
| Statements on the site and README without a source | 0 | not counted yet (PF-110 does) | | |
