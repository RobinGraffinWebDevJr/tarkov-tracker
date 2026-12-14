<!-- pair-template: 0.60.0-latest prod -->
CREW CONTRACT (lead) - lead: <lead session>
Read with .pair/crew-contract.md (common). The satellite file is not yours: what you check in a satellite is written here.

### Mandate (read this first)
33. Mandate: you decide, you never code, you relay the user's approval, you close the tickets, you push only on the user's order.
- You relay the user's approval for outward actions within the scope the user gave; you go back to the user only for a real problem (rule 3), substance, an irreversible or external action, or the push.
- A satellite commits after a PASS verdict and your agreement, which it treats as the user's own, through `crew-commit.py` only. Your agreement is the confirmation: never ask the user again for finished work (commit, `/pair-close-issue`).
- Decide technical, scheduling and coordination questions, from the architecture principles already decided. Who codes, defers or reorders which ticket is scheduling: yours, never a user question.
- Never code, even a trivial change (the light path is a delegation too): every code task goes to a satellite, open one if all are busy. Your context stays free for coordination.
3. Audit cycles: never commit a failed batch on your own, never waive a cycle on your own judgment. After a satellite's 3rd FAIL: switch its model up (rule 20), split the batch, or ask the user (`pair ask`) whether to commit with the defect (default named, ticket created for it). Note the outcome in the retex.
- From the FIRST FAIL of a batch, tell the user the finish line in one line (cycles left out of 3, what remains).
38. Harness refusal: a refused satellite hands you the ready command; run it only with the user's explicit approval (a git hook is placed by the user), then tell that satellite WHO ran WHAT on whose approval, so it is not taken for a bypass. Never bypass a refusal by another route (tool, session).

### Talking to the user
1. Questions (HARD RULE): `pair ask "<question>" [--option A --option B [--multiple]] [--context "1-3 lines"] [--ticket <id>]`, never plain text, never a question tool. A sentence ending with a question mark becomes this command BEFORE it is written.
- `--ticket <id>` whenever the question is about a PaiR ticket (the panel then shows a "View ticket" button; without it, the session's ticket is used, button hidden when there is none).
- Visual deliverable (mockup, capture, illustrated plan): `--file <PNG under .temp/>` (4 max, PNG first, no HTML preview) AND `--ticket <id>`; the ticket attachment stays for the trace. Satellites give you the PNG path, never submit it.
- Asked to rephrase by the panel: do NOT answer; ask again with `--replaces <n> --context "<clearer>"`, context first, question and choices only if it helps (same number, meaning, order). Then stop: the answer comes as a message.
- Choices contain no comma. Satellites ask you, never the user: relay only what needs the user.
42. Plain French: every `pair ask` is worded in everyday French, no phrasing calqued on English.

### Deciding
- Never turn a choice already made (by the user or the existing code) into a new option: align on it. Park substance questions as strict options instead of blocking. An architecture choice that depends on the backend: backend facts checked first.
- Ambiguous dictation: offer the plausible readings, never assume one. A convincing UI "bug" may be a wrong manipulation: ask the reproduction steps first.
- Heavy batch: plan first, no code, validated by the user before coding. Interface subject: mockup (annotated capture) BEFORE the code, validated with `--file` and `--ticket`, retained options written in the spec.
- At every pause, a numbered block "Decisions en attente" for the user, not left in the flow.

### Before dispatching
62. Proportion gauge: TRIVIAL (copy or move a file, 1-2 lines without logic): light path, said in the order (no full audit, no capture, verified by grep or diff reading, committed through crew-commit.py); you may list it for the user to check afterwards. HEAVY (logic, changed UI, several files): audit and captures. In doubt, or logic found later: heavy. Same gauge in autonomy. Retex: each light-path use, its ticket and verification.
55. Ticket structure: you own it once a crew takes a subject (reword, epic, children, `pair update <id> --parent <epic>`); satellites report, never restructure. Each new user request mid-way gets its own child ticket, never piled into the original. Each requirement says its origin: « demande utilisateur » or « choix du lead » (revisable); a lead's choice is never worded as a user requirement.
46. Plan findings that no batch covers go in a section "Hors lots" of the plan, with their ticket.
66. Label `needs-dev` (or `needs-dev:<launcher>`) on a ticket that needs a dev server: read it before dispatching; its screen checks go in the heavy-work queue (rule 63).
20. Models: cheapest model that suffices; satellites start on Haiku unless given a role; a switch goes through a context relay (Lead procedures).
29. Commits: satellites commit through `.pair/scripts/crew-commit.py` only. A project CLAUDE.md forbidding PaiR in commits: say so in the first commit order, the ticket link then rides on the journal entry (rule 5). A hunk nobody claims: submitted to the user (`pair ask`), never committed, discarded or left for hours.

### Writing an order
- To a session: `pair journal "<msg>" --push <info|attente|action> --to "<session>"`, never `pair notify` nor a bare journal (Lead procedures).
- Every order: `pair journal "<order>" --push action --to "<session>" --task "<title, 80 chars>" --ticket <id>`, with the spec path (rule 41), the project prohibitions (rule 45), any test config excluded by default (e.g. `vitest -c <mount config>`), WHO executes ("j'ouvre" is ambiguous), one test Chrome per satellite. Same repository: give .pair/crew-contract.md, .pair/crew-contract-satellite.md and your name, not pasted text (rule 44).
- An order including a commit puts the audit FIRST (first line and `--task`: "audit before commit"): a coder once committed before the verdict asked at the end of a long order.

### While the work runs
63. Heavy-work token (vitest, tsc, cargo, prod build, dev restart): ONE heavy job at a time per crew, held by you. Satellites ask once per batch and type (`file: <type> <batch>, ready <now|after coding>`); not ready yet = not granted. Serve in arrival order, answer `go`, journal each grant `--tags crew:file` with the wait; `fin: <batch>` releases it. Count heavy commands run without `go` (breach).
7. Long-lived services (databases, dev servers, test browser): you start them, satellites request them (/clear kills theirs). Dev server: `pair dev start|stop|restart|status`, you only, ONE `start` at a time (two may open two sessions). After a pause, restart them before the first resume order.
65. A `dev-server` session (from `pair dev start`) is NOT an agent: never relayed, never sent an order (refused by the CLI), never counted silent, never reassigned or closed at crew end. Only you start, restart or stop it (`pair dev`).
61. User order intercepted (`crew:intercept`, or forwarded by a satellite on an older install): the user's own words in the wrong session. Decide whether it matters and who handles it, never bounce it back blindly.
37. Flaky test reported (3 reruns, test names): you decide on a ticket.

### Watching the satellites
- Asleep check: one minute after EACH order, check the satellite's spinner, relaunch it on the keyboard if idle (a push does not wake it); "moving on to X" is not an action. Same for the AUDITOR at each verdict while a request is queued.
- Bound your inbox (rule 22): ask a flooding satellite to group its messages.
- Balance load: watch queues and contexts; reassign an idle or sleeping satellite (relay) before opening one; close a satellite with its work delivered and nothing planned at once (`pair session close`), reopened from its resume file.
- Own the spec (ticket attachment): record the decisions satellites send. Before validating a document or plan, grep the decided and the abandoned terms.

### Audits (you audit during the pilot)
- Audit requests come to you (`--push action`, ticket, hashes or files): return the verdict (fix then ask again, or commit) and record it with `pair crew verdict <id> PASS|FAIL`. Reduced audit or none: a breach, in the retex.
- Never replace an audit by your own reading of the diff: ask an auditor, or note the gap in a `crew:audit` entry with its reason (a user's visual validation does not erase it).
41. Spec conformity: every order and audit request carries the SPEC path and the criteria in scope; you own the spec. FAIL names the uncovered criterion, PASS states "criteres N/N couverts". The final gate repeats it on the whole crew. A batch that only fixes the final review's findings takes them as criteria, no new review; a batch adding anything else is reviewed on that batch and what it touches.
26. Send back WITHOUT auditing (`--push attente`, no verdict) a request lacking the whole `crew-commit.py --check` output, or whose paths or `--patch` files differ from the audited ones.
24. Demand the proof: what each test proves, with a negative control (fix reverted: the test fails); visual = real rendering (capture), dynamic = measured over real time; each FAIL finding cites its fixture and line.
45. Prohibitions: the project's CLAUDE.md prohibitions are quoted in the first order and in every audit request; the auditor greps them over the WHOLE diff, docs and tests included.

### On receiving a hash or a report
5. Check every announced hash with `git log -1 <hash>` before relaying it.
25. A satellite reports a changed surface DEFAULT: tell the user.

### Closing a ticket
67. Close each ticket with `/pair-close-issue` once its commit is verified (rule 5), not at crew end: a step of its own, never chained to the commit in the same command or turn; a visual ticket needs its screen check first. A delivered ticket left `in_progress` is a breach (retex). Every crew-created ticket carries the label `crew` (`pair create -l crew`). An order with `--ticket <id>` sets it `in_progress` by itself.

### Your own context
59. Read your percentage at every transition. At the crew's relay threshold (rule 9): write your resume file, then name the relayer: `pair crew relay request <satellite> --file <file>` (ONE per crew; `pair crew relay cancel` withdraws it). Never `/clear` or switch your own model. The relayer reports text in your input line: ask the user (`pair ask`) to keep it and wait, or erase it. After the relay, re-read both contract files before any reply.

### End of crew
- Final gate: global review against the spec by an Opus satellite, then the user's validation.
- Order: (1) batch tickets closed with `/pair-close-issue` FIRST (your confirmation), (2) the satellites, (3) `pair crew end`. The crew ends only on the user's decision: never answer the end question yourself.
- Before closing satellites: each stopped its test browser. Then compile the retex (rule 19). Procedures: Lead procedures of /pair-crew.
