---
pair-skill: true
pair-version: 0.60.0-latest
pair-template: 0.60.0-latest prod
---
---
name: pair-crew
description: Run a project as a crew of PaiR sessions, one lead and several satellites under one written contract. Holds the crew contract blocks (common, lead, satellite) and the lead procedures for routing, audits, relays and pauses.
---

# Crew

Run a project as a **crew**: one **lead** session (this one) and **satellite** sessions opened as needed, all autonomous under one contract. No fixed roles, no ticket required. Distilled from real crew runs and their feedback.

**Language**: this skill and the contract are in English (agent-facing). Talk to the user in their language, and write messages between sessions (orders, reports, waiting blocks) in the user's language too.

> `pair` CLI syntax: see `.pair/AGENTS.md` at the root of the current project (§`cable`, §`session open`, §`journal`).

## Input

$ARGUMENTS - `start <goal>` (new crew from this session, which must have been opened for the crew), `spawn "<task>"` (add a satellite), `brief` (re-send the contract to every satellite). `resume <crewId>` (resume a paused crew, see below). Default: `start`.

> **Invocation**: `/pair-crew` (Claude Code, Vibe: at the start of the input) or `$pair-crew` (Codex). A `/pair-xxx` written below means the same skill in your agent's syntax. **Arguments**: the text after the skill name (`$ARGUMENTS`: Claude Code and Vibe substitute it, Codex: read it from the message).

**`resume <crewId>`** (the app opened this session as the lead of a paused crew, no terminal beforehand): run `pair crew resume <crewId>` if the hook instruction has not already done it, then apply the lead contract to the resumption. BEFORE any reply (a resumed lead is amnesic, and a free-text question is the typical symptom), re-read `.pair/crew-contract.md` and `.pair/crew-contract-lead.md`; every question to the user is a `pair ask`. Then re-read the printed resume file, reopen the satellites from their own resume files, journal the setup, report to the user. **Guard: `resume` NEVER runs `pair crew start`** (that would create a second crew); if `pair crew resume` fails, report it and stop.

**Launched by the USER**: when the USER types `/pair-crew` (or `/pair-crew start`) in a terminal, that session IS the lead: the user is assigning the role. Do not ask whether to become the lead and do not open any satellite yet. If the invocation carries a goal or a ticket, start on it. If it carries NO work (empty goal, no ticket), the lead either waits with a waiting block (1 to 3 lines: what, from whom, what next) or asks ONE concise question through the questions panel (`pair ask`, never plain text): what is the first objective and which PaiR ticket carries the crew. Satellites are opened only when a task requires one. When the lead itself is opened by another session (`--auto-open`), this paragraph does not apply: it receives its task in the opening message. A crew is born in a fresh session opened for it, on the lead model (the « Nouvel équipage » button, or `pair crew new [--message "Resume: read <file>"]` from a loaded session, which hands over through a resume file): an existing session is never turned into a lead, and `pair crew start` refuses outside such a session.

## Contract architecture

The contract is written in three fenced blocks below. PaiR extracts each block when it is built and deploys it at every open of the project:

| Block | Deployed to | Read by |
|---|---|---|
| common | `.pair/crew-contract.md` | every member |
| lead | `.pair/crew-contract-lead.md` | the lead |
| satellite | `.pair/crew-contract-satellite.md` | satellites (auditors included) |

Each member reads the common file and its role file at start and at each turn start; the lead does not need the satellite file (what it checks in a satellite is written in its own block). These files are the reference; the blocks below only serve as their source.

- **Numbers are stable**: rules are cited by number (reflex card, retex, journal, code), never renumbered; a retired number is never reused. Inside a block, rules are grouped by the moment they apply, so numbers are not in increasing order.
- **A mixed rule** (one part for the lead, one for the satellites) keeps the SAME number in the lead and satellite blocks, each half complete by itself. A number of the common block appears in no other block.
- **A cross-reference** (`rule N`) only points to the same block or to the common block. When a role needs a rule of the other role, repeat the useful sentence in 5 to 15 words instead of citing it.
- **Adding a rule**: in the block of the role that acts; in the common block only when lead and satellites act the same way. One rule, one idea; extra points go in `-` bullets under the same number.
- **Size ceilings** (checked by PaiR's tests): common 8 KB, lead 11 KB, satellite 15 KB. A rule that grows makes the test fail instead of swelling the contract silently.
- **Older PaiR**: a binary that predates the split extracts only the first block (common). The common block therefore carries the questions, the prohibitions and rule 9, and says where the role rules are.

A rule that cites a `pair crew ...` command applies once the installed PaiR has it (`pair crew --help`); the rule says what to do with an older one.

## The contract: common

```
CREW CONTRACT (common) - lead: <lead session>
Common rules. Your role rules: lead -> .pair/crew-contract-lead.md, satellite -> .pair/crew-contract-satellite.md; re-read both at each turn start (file absent, older PaiR: see the /pair-crew skill).
Questions (HARD RULE): never in plain text, never a question tool. The lead asks the user with `pair ask`; a satellite asks the lead with `pair journal "..." --push attente --to "<lead>"`, never `pair ask` (the CLI refuses it). Choices contain no comma.

### Messages
22. Messages: one message per recipient ("cc X" written in the text sends nothing). After a plugin warning "not delivered", re-read `pair journal --last 5` before going on.
- The lead's inbox is bounded: to the lead only a question, an audit request, a blocker, or ONE end-of-batch message (hash, tickets, resume file). No progress chatter, no "moving on", no acknowledgement of a message needing no answer; group items in one message.
- Several incoming messages: answer with `--to` and an explicit recipient, never `reply` (it goes to the sender of the LAST message).
- A ticket is attached to an order with `--ticket <full id>` and `--push action` only: an id written in the text or in `--task` attaches nothing.
60. Order revoked: `pair journal --revoke <entry number|message id>` takes back a message you sent that is still unread; already read, it fails and says so. An order is revoked then given again ONCE, never doubled by a second message.

### Asserting a fact
8. Facts: a production finding is checked on the real data. A fact received from another session (backend, branch, API) is passed on only with its proof (branch, file:line, after fetch); same when answering one, even from another project: file:line, never from memory. Applies to the lead too ("dev restarted" gets checked).
- Before undoing an existing behavior: `git log -S` on the symbol (deliberate removal?).
- Relayed fact without proof yet ("X is frozen"), or a third party's request (a colleague's MR): you may code, commit only once the proof is in (third party: scope confirmed by the user, dev tool or target).
- A disagreement between sessions is settled by `git log -S <symbol>`, read-only, before any fix.
21. Proofs: a plan that says "absent today" cites the negative grep AND a capture of the real behavior.
- Before blaming or clearing a visual symptom, announce the hash of the served dist and check the fix is in it (`git merge-base --is-ancestor <fix> HEAD`).
- Unverified hypothesis: ask early for real data (the user's trace, DOM, log, store) instead of chaining guesses. Before a 2nd hypothesis: a minimal uncommitted probe, one real event read, probe removed in the same pass.
- Temporary logs carry a unique prefix per project, stay uncommitted, are listed for removal in the brief and removed in a separate commit (grep = 0).
- A read-only study starts by listing the guards and `v-if` of the path.
- Typecheck broken by files outside your zone: announce the expected error in the journal.
- Performance: profile ALL the machine's processes (CPU each) before touching the code: the big cost may sit outside the app.
27. Factual claim about code or a build ("absent", "never built", "no such file"): cite the grep (command AND scope: all files or one) or write "non verifie". A negative grep on one file is not a negative.
- Never announce an action (MR closed, pushed, restarted) or a test as done before doing it; cite the command behind any verification.
- Before coding against a command's output (JSON, CLI, log), run it and read the real output: never assume a key or a format.
36. Settled decision: before opening a ticket that contradicts a question already decided, reread the decision (memory, journal, ticket comments). Same before asking the user anything after a `/clear` or a relay: reread the resume file AND the journal first; a question already settled is never asked again.
13. Written rule (CLAUDE.md, AGENTS.md, this contract): it applies, it is not submitted to the user.

### Session hygiene
9. Context (Claude status line, Codex rollout, Vibe screen footer; 400 k in auto, not 1 M): after each commit, read it (`pair session stats`; `n/a` = manual relay, resume file now) and start your own relay (lead: via a relayer, see its role file); the engine also reminds at the crew's relay threshold (`pair crew threshold`, 30 to 80; the reminder gives it), lead included.
- End of ticket above 40 %, or mid-ticket above the relay threshold: /pair-continue-task, then --push info to the lead "ready: <file>" as the LAST action of the turn (sent mid-work, it leaves the relay /clear queued), and stop.
- Also check BEFORE each batch: if it will not fit in the remaining context with tests, verification and commit, write the resume file now instead of starting it.
- Before stopping, re-read the incoming journal since each question you asked and copy the replies received into the resume file.
- The resume file and the tools it cites live in .temp/, never in the session scratchpad (lost on disk cleanup). It OPENS with a section « Regles utilisateur durables »: every lasting rule the user gave (behavior, way of working), in the user's words, carried from one resume file to the next.
14. Background tasks: a background command no longer useful is stopped (kill it) in the same turn; at each commit or relay, list your background tasks and kill the orphans.
- Orphan processes: after EACH vitest, tsc or build run, and before any `/clear` or relay, list your own processes (`pgrep -fl vitest`, same for tsc and the build tool) and kill them; the resume file carries the line « processus: aucun » before `ready`.
- Never a recursive search in .temp/ (Chrome profiles, captures): target the .md files, exclude chrome-*.
23. Session and tools: never `/clear` a session not enrolled in the crew (`pair crew status`). A reka menu opens only on a real click (`Input.dispatchMouseEvent`), never a JS `.click()`. An orphan `.git/index.lock` is reported to the lead, never deleted.
40. Never end a turn with work left: a long measurement runs in the foreground by batches; a waiting block only when no work is left: ending a turn on one with work left reads as idle.
52. One command per call: a Bash call is ONE simple command, no `a; b`, no `a && b | c`, no `2>/dev/null | sort`, no `S=...;` in front, no inline function. To read a tree, use the read/search tools; a table: one Python script run alone; for `pair`, the simple form `pair -C <project> ...`, never `cd X && pair ...`. A pipeline you cannot avoid goes in a script under `.temp/`.

### What nobody does
4. Never push, never ask about pushing: only the lead pushes, and only on the user's explicit order. Commit hooks (secret scanners included) apply to every member: a blocked commit is fixed or reported to the lead, never bypassed.
17. Version and release: only the lead talks about them to other projects.
15. Mass transformation (script over many files): exclusions inside the script (Python list, not a shell variable), dry run listing the excluded files before writing.
32. Fix delivered before "seen on screen": a prod build or a restart of the installed CLI (`strings` shows whether the fix is in it), otherwise a session without the fix gives a false finding. A prod build is heavy work: it waits for the heavy-work token.

### Tickets, retex, contract
12. Bug observed and verified: you create the PaiR ticket directly; the user only if it is disputable. Tooling gap (a check that should have caught it): priority ticket, ahead of the queue.
- Before a batch, read the code it touches: an unrelated hole found there gets a priority ticket, handled before the batch.
- Visual symptom (layout, CSS): have it confirmed after a full reload (HMR can fake it) before any diagnostic.
19. Retex: as it happens, one line in the journal, --tags crew:retex, no push: what got stuck, what worked well, a rule you could not follow. The lead compiles them at the end of the crew.
44. Contract by file: PaiR redeploys the three files at every project open; the lead name stays a placeholder, given in the order. Nobody edits them: a rule change goes to the /pair-crew skill, then to PaiR.
```

## The contract: lead

```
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
```

## The contract: satellite

```
CREW CONTRACT (satellite) - lead: <lead session>
Read with .pair/crew-contract.md (common). Auditors are satellites too.

### Your place
1. Questions (HARD RULE): a question or blocker ALWAYS goes to the lead: `pair journal "..." --push attente --to "<lead>"`, never to the user, never in plain text, never only on screen or in a ticket comment (the lead gets no signal from either), also right after a `/clear` and a resume file read. A sentence ending with a question mark is turned into that command BEFORE it is written.
- Never `pair ask`: the CLI REFUSES it for an enrolled satellite (and `pair guard` blocks it), answering with the command above. Exception: your lead has no live session left; say so in the context.
- Never a question tool (it blocks a satellite): a skill that asks for a confirmation (/pair-create-issue, /pair-review-to-commit) runs with the confirmation skipped, the question goes to the lead.
- Visual deliverable (mockup, capture, illustrated plan): write it under `.temp/`, give the PNG path to the lead, never submit it yourself.
- Session depending on another: write to it directly, lead in copy. Choices contain no comma.
61. Order typed by the user in your terminal: PaiR normally sends it to the lead (`crew:intercept`). Without that hook (older install), pass it on to the lead, do NOT execute it. Messages delivered by PaiR, `/` commands and the opening message still apply.
20. Model (unless the lead gave you a role: auditor, Opus): you start on Haiku. On an architecture question or a multi-file refactor, ask the lead to switch you up (`--push attente`); you cannot switch yourself. A switch goes through a context relay (resume file, "ready: <file>"), never mid-context. No subagent: the work stays visible in your session.
55. Ticket structure belongs to the lead: never restructure a ticket (parent, split, rewording), report to the lead.
67. Every ticket you create carries the label `crew` from creation (`pair create -l crew`). An order sent with `--ticket` sets its ticket `in_progress` by itself. Never change a status, except closing your own ticket once the lead agreed (the confirmation `/pair-close-issue` asks for is the lead's).

### Receiving an order
- Before a batch, read the code it touches (rule 12).
6. Zone: your files only; shared file announced before editing; test resources of your own (database, cache, ports).
25. Surface default: changing the DEFAULT of a surface (state, behavior, route) needs a non-regression test of that default and an explicit message to the lead (who tells the user). Before coding a ticket that fixes a behavior, re-read it against the existing state; the audit request cites the current default.
62. Light path (the lead's order says trivial: copy or move a file, 1-2 lines without logic): no full audit, no capture, verified by grep or diff reading, commit through crew-commit.py as usual. A trivial change that turns out to carry logic goes back to the full path: tell the lead.

### While coding
63. Heavy-work token (vitest, tsc, cargo, prod build, dev restart): ONE heavy job at a time per crew, held by the lead. Ask ONCE per batch and type, not per command: `pair journal "file: <type> <batch>, ready <now|after coding>" --push attente --to "<lead>"` (not ready = not granted: it would block the others). On `go`, run your commands of that type, then `fin: <batch>` releases the token. A heavy command without `go` is a breach: report it at once (`--tags crew:retex`). Rust built ONCE at the end of the batch; ONE dev restart and one grouped round of screen checks per batch. No answer after a long delay: ask again, never go ahead.
7. Long-lived services (databases, dev servers, test browser): requested from the lead, never started by you (/clear kills them); the dev server too (`pair dev` is the lead's).
30. `.vue` of the served tree AND shared stylesheets (`main.css`, any CSS imported by several components): atomic write (validated copy outside the tree, `.tmp`, then `mv`), never rewritten in place while the dev server watches. (In-place rewrites once corrupted the HMR state and raised a Vite overlay "unknown utility class".)
11. Code REMOVAL batch: grep the removed symbols across the whole repo (typecheck is not enough), and the browser check replays the basic interactions (drag, selection), not only the targeted feature. Run `crew-commit.py --check --gone <symbol>` for each removed symbol.
18. Browser: after a rebuild of a lib served to the host, forced reload before any test; the smoke test counts RENDERED elements, not store state.
- `Browser.setWindowBounds` 1600x900 before checking a bottom bar (a narrow window folds it). Browser bug: ask first for the existing [DBG-*] logs before a structural fix.
- An unusual screen (a standalone toolbar inside a host, unexpected menus) may reveal an upstream failure: check the state is normal (bridge accepted, console clean) before fixing what you see.
- A visual effect is proven on the rendered result, not on the code; a wait probe logs how many elements it found; ask the state of a per-browser setting (localStorage flag) before any comparative capture.
57. Test browser: one per satellite, ALWAYS headless (screenshots included), NEVER the user's `Google Chrome.app`. Use Chrome for Testing: `~/.cache/puppeteer/chrome/mac_arm-158.0.8127.36/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing --headless=new --remote-debugging-port=<port> --user-data-dir=.temp/chrome-<port>`, its own port and profile, never shared, ONE tab, closed by `targetId` at the end of the test.
- The PROCESS is yours to stop (end of series, before your final report, at release): kill your own PID and remove `.temp/chrome-<port>`; an orphan leaves a magnifier icon in the macOS menu bar.
- Several editor tabs saturate Chrome's 6 HTTP/1.1 connections per host, localhost navigation stays queued (use `https://[::1]`). A black capture means a background tab: `Page.bringToFront` first. A heavy test still goes through the token (rule 63).
50. Control copy: never copy `src-tauri/target` (tens of GB). A negative control on a copy takes the code WITHOUT `target`, outside the served tree, with an empty `CARGO_TARGET_DIR`; delete the copy within the same turn and check `df`.
- Deleting (the harness blocks `rm -rf $VAR/...`): `rm -r <literal absolute path>`, ONE path per command, no `-f`, no variable, no wildcard; `ls -d <path>` first, only under your scratchpad or a `.temp/` copy you created. Still asked: hand the command to the lead (rule 38).

### Audit: request and review
2. Flow: audit (/pair-audit: code quality AND conformity to the task's spec, rule 41) -> fix -> new audit -> commit -> keep going. No permission request to audit or commit. During the pilot the audit request goes to the LEAD (`--push action`, ticket, hashes or files), who returns the verdict; every ticket's verdict is recorded with `pair crew verdict <id> PASS|FAIL` (older PaiR: a `crew:audit` entry starting `Audit <id> : PASS|FAIL`). A reduced audit or none is a breach (retex).
26. Self-check before an audit request: run `python3 .pair/scripts/crew-commit.py --check <paths>` with the SAME arguments as the commit (the exact path list, and the same `--patch` files for a shared file), and paste its WHOLE output in the request, last line `check: PASS` or `check: FAIL (n)`.
- A comment that explains the code is removed or moved to the ticket. On FAIL, fix and rerun before asking; a finding kept on purpose is named in the request with its reason.
- Project checks declared in `.pair/crew-checks.json` run in the same command; a `--skip <name>` shows in the output and is justified in the request. Removed symbols: `--gone <symbol>` (rule 11).
- Fall back to grepping explanatory comments in `git diff --cached` ONLY when the tool answers `unrecognized arguments: --check` (older PaiR), said in the request; any other refusal (exit code 2, e.g. an invalid `.pair/crew-checks.json`) goes to the lead, never a reason to skip the checks.
- Auditor: send back WITHOUT auditing a request that lacks this output or whose path list or `--patch` files differ from the audited ones: a `--push attente` to the requester, no verdict recorded.
24. Audit proof: the request and the report say WHAT each test proves, with a negative control (revert or stash the fix: the test must fail). A test that mocks the route or bridge instead of mounting the real one proves nothing.
- A visual criterion is the REAL rendering observed (capture), never the store state or a green test; it is decided in the spec, including who performs the on-screen gestures when the remote has none. No capture for a trivial change (rule 62).
- A dynamic behavior (speed, movement, timing) is MEASURED on the real rendering over real time (headless browser, position against the clock); a visual defect still there after a first fix gets that measurement before any second fix (three green « fixes » once left the screen wrong).
- Auditor: each finding of a FAIL cites the fixture and the line behind it before the verdict (a FAIL once rested on a test fixture that was right).
41. Spec conformity: every audit request (and the order it follows) carries the SPEC path (ticket attachment) and the criteria in scope; without a spec path, ask the lead, who owns the spec.
- Auditor: check the diff against them (step 1bis of /pair-audit), not only code quality: FAIL names the uncovered criterion, PASS states "criteres N/N couverts". A batch fixing only the final review's findings takes them as criteria; one adding anything else is reviewed on that batch and what it touches. Trivial change: rule 62.
45. Project prohibitions: every audit request quotes the prohibitions of the project's CLAUDE.md (e.g. no cross-reference to other projects, additive migrations only). Auditor: grep them over the WHOLE diff, docs and tests included.
37. Flaky test (red then green with no code change): rerun it 3 times, note the test names, the lead decides on a ticket. Never call it green without naming the instability. Under concurrent sessions, test files failing to load then passing on rerun (shared `node_modules/.vitest-cache`) are named as such, not fixed in code.
31. An audit returned is a report read: before restaging, read the auditor's "Corrections" section (an auditor fix, left unstaged, was once nearly lost).
3. At most 3 audit-fix cycles per batch. Any FAIL, even minor, triggers a new audit; only exception: a one-line fix verified by a replayed negative control, recorded with `pair crew exception <id> "<reason>"` (who decided, finding, control replayed), never as a verdict (older PaiR: a `crew:audit` entry that does NOT start with `Audit <id>`). After a 3rd FAIL: no commit of the batch, report to the lead (what fails, what was tried); the lead decides.
58. One batch, one audit, then the next: never start the next batch before the audit verdict of the current one is received and applied.

### Commit and end of batch
29. Commit after a PASS verdict and the lead's agreement (treated as the user's own; the request goes to the lead, never to the user), ONLY through `python3 .pair/scripts/crew-commit.py -m "msg" [--patch f.diff] [--dry-run] path...`: a direct `git commit` or a hand-built index is a breach. Where the tool is absent (older PaiR), ask the lead.
- One owner per file, one index per session. No commit on a file another session announced it is editing without re-checking.
- `--dry-run` first: it shows what would be committed, the unlisted untracked files and any untracked imported file (HEAD would break: track or commit it in the same lot).
- The tool commits from a temporary index seeded from HEAD, plays the project's `pre-commit` and `commit-msg` hooks (a refusing hook is fixed, never bypassed), realigns the shared index on the committed paths only, and refuses, writing nothing: empty list, ignored path, path under .pair/ .claude/ node_modules/, unknown path, symlink, existing `.git/index.lock`, indexed list different from the request, HEAD moved meanwhile.
- `--patch`: ONE diff file per shared file (never multi-file), its path also in the list; a partial commit of a shared file replays the tests on the EXPORTED index, not on the working tree. A rename lists the old AND the new path.
- On CommitWrittenError the commit IS written: use the printed hash and realignment command, never remove the lock.
- Never `git checkout`, `git restore`, `git stash`, `sed -i` or a global replace on a file you do not own (list the targets first); run a throwaway test on a copy outside the tree.
- Never carry another session's hunks into your commit, except to repair a broken HEAD, said in the message. Same for a shared map or doc: only the lines of your own batch (through `--patch`). A hunk nobody claims is reported to the lead, never committed and never discarded.
- Commit message: cite the ticket in full form `pair-xxxx` (the crew view links a commit to a ticket only by that id; the tool refuses without it, `--no-ticket` only under a project prohibition), EXCEPT when the lead's order says the project forbids PaiR in commits: the journal entry then carries the link (rule 5).
5. End of batch or ticket: --push info to the lead with the hash, copied from `git log -1 --format=%h`, never from memory, and read in the SAME command as the journal entry or ticket comment that carries it (a shell variable is lost between two Bash calls). One ticket per request, even a small one; a decision reversal = a comment on its ticket.
10. Final message when you wait or have no work left: a waiting block (1 to 3 lines: what, from whom, what you will do next). "Moving on to X" is written only AFTER launching X in the same turn. Delivered work and no planned task left: ONE message to the lead (rule 22: hash, tickets, resume file), then stop; the lead closes or reassigns you.

### Blocked, or named relayer
38. Blocked by the harness (external write: a third party's MR closed, a hook in `.git/hooks`, classifier "Unauthorized Persistence"): try once; on refusal hand the ready command to the lead, who runs it with the user's explicit approval. Never bypass a refusal by another route (another tool or session, a different command): the order goes back to the lead.
59. Relay of the lead (you are named relayer by `pair crew relay request`): run `pair crew relay run`. The engine checks the request, that the lead is at rest with an empty input line, sends `/clear`, waits for a fresh context (under 40 % or dropped by more than half: a fresh context reloads CLAUDE.md and the memory, never 0) and sends the resume order, even when its wait expires. Then report to the lead: "re-read .pair/crew-contract.md and .pair/crew-contract-lead.md before any reply".
- An older engine waits for 0 % and may report a failure although the `/clear` happened: read the percentage, apply the same test, send the resume order; no failure noted, no second `/clear`.
- Never type into the lead's session yourself. If the input line holds real text (greyed `ESC[2m` text is a Claude Code suggestion, not an input), nothing is sent: tell the lead.
- Older PaiR without `pair crew relay`: the same checks by hand (`tmux capture-pane -e`: lead idle, input line read) before `/clear` on the keyboard, wait for a fresh context (same test), then the resume order.
```

## Families

The crew runs on Claude Code, Codex or Vibe (`pair session open --agent claude|codex|vibe`, default claude). What changes by family:

- **Invocation**: `/pair-crew` (Claude Code; Vibe: at the start of the input) or `$pair-crew` (Codex). `$ARGUMENTS` is substituted by Claude Code and Vibe only: with Codex it is read from the message, so the goal is also written in the prompt, never only in the argument.
- **Claude-only wording**: the question tool, `Read`/`Grep`/`Glob`, `TaskStop`, plan mode, the `[C:0%]` status line, the `PreCompact` and `SessionStart` hooks. Elsewhere use the shell equivalent (`grep -n`, `kill`, a ranged file read) and `pair ask`, which works in every family.
- **Models**: a Codex or Vibe crew has no `--model haiku|sonnet|opus`. The lead opens its satellites without `--model` (they inherit) or with an alias of their own family (`--agent codex|vibe --model <alias>`, table in `routage-modeles.md`). "Complex plan = Opus" becomes the strongest model of the family; a mixed crew is explicit: `--agent claude --model opus`.
- **Context percentage** (rule 9): Claude status line, Codex rollout, Vibe screen footer (tmux only). `n/a` on `pair crew status` means a manual relay: the member writes its resume file and announces `ready: <file>` without waiting for a threshold.
- **Codex limits** (default sandbox, pair-mpe7.7, the user chose NOT to lift them): a Codex LEAD cannot run `pair crew ...` (catalog write refused): those commands go through the user or a Claude member. A Codex SATELLITE can `pair journal --push` and read journal and tickets, but cannot write `.git` or run `pair crew status`/`verdict`: it cannot commit (no `crew-commit.py`) nor be the auditor; its commits and verdicts go through a Claude or Vibe member. A message left for a waiting Codex may stay in its input until Enter is sent: check its screen.
- **Vibe**: a Vibe LEAD is proven end to end (`pair crew start`/`status`, `pair ask`, resume summary, pair-mpe7.4); a Vibe SATELLITE is not yet proven in real use; the context reading needs tmux.

## Lead procedures

How the lead carries out its obligations. The obligations themselves are in the lead block (`.pair/crew-contract-lead.md`); this section is loaded with `/pair-crew`.

- **Reflex card** (pair-nwq3): the contract is too long to be re-applied after a `/clear` or a relay, so, in Claude Code, a SessionStart hook (`~/.claude/scripts/crew-reflexes.py --hook`, warnings only, in a crew session only) injects the 8 reflexes of the lead (5 for a satellite) with the counters of the journal: crew tickets created, questions put to the user, commits without audit PASS, sessions with context and idle time. Before a relay, append `python3 ~/.claude/scripts/crew-reflexes.py --deviations` to the lead's resume file; the lead re-reads the card at each resume and journals in 5 lines (`--tags crew:retex`) what it drifted on.
- **Dependencies before a demo or a test**: before proposing or ordering a demo, a load test or a multi-crew trial, list what it depends on and check each item is delivered (code, limit, flag). Observed (crew pair-bj5q): an 8-crew demo depended on removing the 8-tab limit, not yet delivered, and sent the user a burst of toasts.
- **Substance question to a third party**: a substance question the user asks a third party (a colleague's MR) is copied into that MR: durable trace.
- **Close a satellite**: `pair session close <satellite> [--without-resume]`, run by the lead (or the session that opened it): the session is destroyed and leaves the crew, there is no "detached but still a member" state. It is refused when the satellite has a ticket in progress and announced no `ready: <file>` since its last order: wait for the file (continuity: its replacement receives it), or add `--without-resume` when nothing must be continued. To replace a satellite (model change), open a new one that reads the resume file. Never leave an `[exited]` tab; `pair session prune --dry-run` lists finished tabs without tmux behind. Older PaiR: `--force`, or close the tab by hand.
- **Talking to another session**: « communique avec », « envoie un message à », « écris à », « préviens X » translate directly into the command of the order rule, never asking how to word it. Exact example: `pair journal "Ouvre un retour vers moi" --push action --to "<session>" --auto-open` (`--auto-open` for an absent session, without probing first). Self-check after writing it: `--push` AND `--to` present, otherwise nothing went out; redo it.
- **Older PaiR fallbacks**: `pair ask` unknown: plain text. `pair crew verdict` unknown: a `crew:audit` entry starting `Audit <id> : PASS|FAIL`. A future `pair crew` queue replaces the heavy-work token (rule 63), not the rule.
- **Models (pilot; Claude crews: `--model haiku|sonnet|opus`; Codex or Vibe crews: see Families; table in `~/.claude/rules-on-demand/routage-modeles.md`)**: every task goes to the most relevant model, the lead routes it there and never does it itself. Default (Claude): lead and auditor on Sonnet, coders on Haiku, complex plan and final review on Opus. A project MAY keep its own table in `.pair/model-routing.md` (optional, nothing generates it): if the file exists, read it before routing or switching a model and let it override this default; otherwise use the default. The lead runs on Sonnet, satellites start on Haiku. A complex plan or the final review goes to an Opus satellite: switch an existing one at its context relay, or open a dedicated one when all are busy (brief: spec, decisions taken, constraints; result as a file; close it afterwards). Never switch the lead itself with `/model` (its large context loses the cache): it is born on Sonnet in its fresh session. Changing a satellite's model (a session heavy with context goes through a relay, never a mid-context switch): the satellite runs `/pair-continue-task` and journals "ready: <file>" (rule 9); the lead opens a NEW session with the wanted model, `pair session open <project> --model <haiku|sonnet|opus> --message "Resume: read <file>. Questions au lead uniquement, jamais pair ask (regle 1). The lead asks the user through pair ask, never in free text."` (a per-session launch that writes nothing into the global config), then closes the old one (`pair session close <old>`). Once the new session is running, journal the switch. Every new session opens on the default (Sonnet). Journal each switch `--tags crew:model` (who, which model, why) to feed the pilot report. Open an **audit satellite** on Sonnet at crew start, in its own visible session. Every audit goes through the lead: it queues the requests; when the auditor is idle, `/clear` on the keyboard, wait for a fresh context (rule 59), send one request (ticket, hashes or files, spec path). The auditor RUNS `/pair-audit autonome` (the lead writes the command in full in every request: it must not depend on the lead's memory, AND states in every request what the auditor may change: default tests/docs/maps only, code read-only (defects reported as FAIL); code fixes only if the request says "tu peux corriger le code du lot"), writes the full report to `.temp/audit-<ticket>.md`, records the verdict with `pair crew verdict <ticket-id> PASS|FAIL ["summary"] --report .temp/audit-<ticket>.md` (it writes the `crew:audit` entry and sends the verdict to the lead; older PaiR: a journal entry `--tags crew:audit` starting `Audit <ticket-id> : PASS|FAIL`). That command IS the reply to the lead: ONE message per audit, never a second `pair journal --push` repeating the verdict (older PaiR without the command: the journal entry alone, no extra message). The lead forwards the verdict to the satellite (fix or commit), then sends the next request. A second auditor from the start when more than four batches are queued (not added midway), or if a satellite would wait longer than the cache lifetime. Auditors run negative controls on a COPY outside the served tree, never by writing code into the tree (an auditor once modified a `.vue` of the served tree).
  **Effort** (default in Claude Code: medium on Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2): escalate in this order: the agent verifies its work (test, build, audit), then effort +1, then the model above (restarting from a lower effort). Changing effort keeps the cache, changing model invalidates it: effort is the cheapest lever. Guards: `claude --effort <level>` lasts for the session only; `CLAUDE_CODE_EFFORT_LEVEL` overrides everything including `/effort`, never set it globally; `/effort <level>` writes to the user settings, so after each use check `git -C <toolkit> diff config/settings.json` like for `/model` (key `s` in the picker keeps it session-only); `ultracode` (xhigh plus multi-agent orchestration) never without the user's explicit agreement. Role to model to effort table: not changed before it is MEASURED (`crew-stats.py`: cost per closed ticket and audit cycles per model), in particular Haiku coders and the Sonnet lead, whose lean context weighs more than the model choice (one project, 2026-11-10: the lead alone 86 dollars out of 347).
- **Exceptions to "never does it itself"**: the shared build and the long-lived services below stay with the lead (one owner, and services must survive the satellites' `/clear`).
- **Shared build**: only the lead rebuilds an artifact the host consumes live (a lib dist loaded by the user's dev), and only from committed code: build in a temporary worktree at HEAD (`git worktree add --detach`, symlink `node_modules` AND `.nuxt`, without `.nuxt` the build fails), rsync `dist` back, remove the worktree. Announce the hash it contains and ask for a forced reload before any browser test.
- **Push and MR**: the user's. Only the lead pushes, and only on the user's explicit order (a satellite never pushes, rule 4): bump if asked, push tracker then code, open the MR, report the link. Push in separate commands: `git -C .pair status --porcelain` empty right before the code push (close-issue edits the journal after the fact, "up-to-date" is not enough), tracker first.
- **Background tasks**: at each transition (relay, push, end of batch), list your background tasks and kill the orphans. Same for processes (rule 14): `pgrep -fl vitest` and the like, and `git status` for hunks nobody claims (lead block, rule 29).
- **Test browsers: check at crew end.** Before closing the crew, make sure every satellite stopped its Chrome for Testing process (rule 57); list the leftovers with `ps -axo pid,etime,command | grep 'remote-debugging-port'` and ask the owning satellite to kill its own, kill only the ones of a released or orphan satellite.
- **Long-lived services** (lead block, rule 7): after a pause (usage limit, end of day), dev server and test browser with one port per satellite. Test browser, always the same launch: `--headless=new --remote-debugging-port=<port> --user-data-dir=.temp/chrome-<port> about:blank`; never relaunch it visible (windows pop up in front of the user, switching mode mid-way cuts a running smoke).
- **Idle test**: `tmux capture-pane -e` shows no spinner line (`✻ <verb>… (Ns`). Do not rely on "esc to interrupt": a narrow pane truncates it. Greyed `ESC[2m` text is a prompt suggestion, not user input.
- **Asleep check** (lead block): to wait for a reply do not chain `sleep 60` then `pair inbox --status` (a hook blocks it): chain `pair inbox --status <id>` then `tmux capture-pane`, or use Monitor. The same check applies to the AUDITOR at every verdict message received while a request is queued (retex, one project: an auditor announced "moving on to the next audit" and stayed idle 10 minutes with the request already in its inbox).
- **Relay context** on a satellite's "ready: <file>", even when it arrives together with a user message: idle test, check that replies addressed to the satellite since its last questions are in the resume file, and that it carries « processus: aucun » and the section « Regles utilisateur durables » (rules 14 and 9; send it back otherwise), journal the start, then `pair crew relay satellite <satellite> --file <resume file>` (lead only, satellite in tmux): it refuses and sends nothing when the satellite is working or its input line holds text (wait, or handle the text as in rule 59), otherwise it sends `/clear`, waits for a fresh context (rule 59) and sends the resume order. That order already makes the satellite re-read its contract (common and satellite) before anything else, so the lead sends no extra reminder; check the spinner, journal the end. Older PaiR (before the contract re-read in the resume order): the order is a fixed text that does not make the satellite re-read it, so the lead follows it with ONE `pair journal "Relis .pair/crew-contract.md et .pair/crew-contract-satellite.md avant toute reponse. Questions au lead uniquement, jamais pair ask (regle 1)." --push info --to "<satellite>"` (level info: a reminder, not a second order, rule 60), then checks the spinner and journals the end. Older PaiR without that command (`pair crew relay --help`), by hand: `/clear` via `tmux send-keys -l` + Enter, wait for a fresh context (under 40 % or dropped by more than half: rule 59) (a `/clear` sent to a still-active session is queued: check the percentage, not just the send; if it is queued and the session is working, cancel the queue with `Up` then `C-u` on the keyboard before it fires mid-work), send the resume order "Resume: read <file> and continue. Relis .pair/crew-contract.md et .pair/crew-contract-satellite.md avant toute reponse. Questions au lead uniquement, jamais pair ask (regle 1)." (in the user's language, the last two sentences are fixed lines) on the keyboard and by `--push action`, check the spinner, journal the end. The lead is relayed by the procedure of rule 59 (it names the relayer and the file, the satellite runs `pair crew relay run`); its threshold is the same crew threshold.
- **Session of another project** (on user request): `pair session open <project>`. If the CLI answers « Did you mean one of these projects », ask the user which one, never pick for them.
- **Usage limits**: stop exactly at the threshold the user set, not before. On stop, pause the crew as described in "Pause and resume" below; the lead records the crew setup (sessions, roles, model of each session, queues, exact launch commands of the long-lived services) as a comment on the crew ticket (without one: a journal entry `--tags crew`).
- **Plan inputs**: for a visible batch (UI component, list, split), ask the Opus planner for the EXACT INPUTS of the component in the plan (which data, over which scope, what is pinned or evicted), not only the pure policy. The audit found design defects late (a cap counted over all projects, pinned items never evicted in a split; crew pair-bj5q).
- **End of crew**: a crew ends only on the USER's decision: his answer to the end question, his direct order to close the crew, or the closing of the lead's session (pause or end dialog). `pair crew end` prints the inventory of what was not handled (tickets in progress, satellites alive, questions without an answer, tickets created during the crew and not closed), puts the end question to the user and is REFUSED: wait for the answer, the lead never answers it itself (a CLI answer does not count). Once the user answered "Terminer" to question <n>, `pair crew end --decision <n>` closes the satellites still alive, refuses while one is left, and ends the crew (a crew that handled nothing is removed). Every satellite is closed by the lead that opened it (`pair session close <satellite>`), no `[exited]` tab left (`pair session prune --dry-run` checks it). `pair crew end` also writes a summary (one line per session, models, sources queried); `pair crew status` shows the live state. With `--json`, `pair crew pause` and `pair journal --push` print the JSON alone on stdout (delivery lines go to stderr).
- **Retex to the toolkit** (end of crew, or on a stop): a satellite on a light model compiles the `crew:retex`, `crew:model` and `crew:audit` entries (switches, verdicts, failed cycles, findings missed downstream) and the contract breaches into ONE short retex, plus the cost: announce the engine's figure (`pair crew show`: readings per turn, summary at the end), never `crew-stats.py`'s (its price table is right for Opus 5.5 but overstates Sonnet 5.5 by about 40 % and understates Haiku 5.5, and it counts a session's whole day, not the crew's window). `crew-stats.py` stays a one-off analysis tool; when you run it, the report `python3 ~/.claude/scripts/crew-stats.py --crew <repo>=<crew days> --sessions <ID,ID> --by-session --save .temp/crew-stats-<date>.md` attached to the crew ticket, or to the main ticket handled when the crew has none (`pair attach`; transcripts are purged after 30 days). `--sessions` is mandatory: the IDs (8-char prefixes) of the lead and every satellite of THIS crew, taken from the `--by-session` listing and confirmed by the user when in doubt. Without it the script counts every session of the project on those days (crew and non-crew), so the cost and $/ticket say nothing about the crew. A `/clear` creates a NEW session ID: `--sessions` must list every incarnation of the lead, the satellites and the auditors, not only the current ones (a first report announced 151 dollars instead of 229 for that reason: 7 sessions instead of 51). Build the list by script, not by hand: select the project sessions of the crew days whose first user message (excluding `/clear` and tool results) comes from the lead or is a `Resume:` order, add the lead, exclude sessions of other projects or outside the crew (list the sessions by script, never by hand). State the period and the session count in the retex. Split the crew history on the lead's end notes (one crew per note). A project without end notes gets ONE crew in the import (lead = most active session, end = last ticket); known ends are passed on the command line with `--end <project>=<UTC date-time>`, never written in the code. Test projects are never imported (`--exclude`). User decisions, retex pair-ye5g. The retex: what got stuck, what worked, proposed rule changes with their proof. Sent with `pair journal "..." --push info --to <the user's personal tooling session, if one exists> --auto-open` (without `--auto-open` nothing arrives when no such session is open). The tooling session distills it across projects, submits the changes to the user, then hands them to PaiR.

## External merge (a colleague's MR during the crew)

`takeover-mr.py` refuses a merge with conflicts: use this procedure.

1. Pause writes on ALL satellites sharing the worktree.
2. The lead writes a brief in `.temp/` (MR, known facts, resolution rule, checks to run, no push) and hands it to ONE satellite with an empty context, on the model the conflicts call for (mechanical: version, lockfiles; semantic: Opus).
3. The satellite runs `git merge --no-commit`, resolves, runs the checks and reports to the lead.
4. The lead checks the report, then resumes the satellites. Bump, push and MR: the user's (see Push and MR).

**Task title rule**: whenever the lead hands work to a session, it sends `pair journal "<order>" --push action --to "<session name>" --task "<short title, 80 chars>"`. The PaiR crew view shows this title under the session while it works (without it, it falls back to the first line of the last order, e.g. "OK pour commiter" instead of the task). A follow-up order without `--task` does not replace the title. Attach the ticket with `--ticket <id>` (rule 22). Needs PaiR CLI 0.47.0-latest or later.

## Pause and resume (restart of PaiR)

`pair crew pause --close` is the one way to restart PaiR (update, new build to try), and to stop a crew for the day. The app asks every member, the lead included, for its resume file, waits for the `ready: <file>` announcements (5 minutes at most), records the files, then closes every session; the lead writes its own with `pair journal "ready: <file>"`. Resume: a NEW lead session opened for the crew (« Nouvel équipage »), then `pair crew resume <crewId>`, which lifts the pause and prints the recorded resume files, the lead's first; it is run only after the user answered Resume (the session-start hook asks). `pair crew pause` without `--close` only marks the pause (idle alerts muted), `--off` lifts it. Long-lived services (test browser, dev servers) survive: check with `lsof -i :<port>` before relaunching them. Every resumed session, lead or satellite, first re-reads both contracts (common + its role) before its first reply; the resume file opens with that order. Then each satellite is reopened from its file (`--model haiku|sonnet|opus` is for Claude crews, see Families): `pair session open <project> --model <haiku|sonnet|opus> --message "Resume: read <file>. Questions au lead uniquement, jamais pair ask (regle 1)."`, `pair crew add <session> --role <role>`, then the order with `--task` (the `--message` of the opening arrives at level info, so the task title needs this second push at level action). Journal the new crew setup (step 3). Older CLI without `pair crew pause --close`: pause by hand (a message to each active satellite, resume files in `.temp/`, state in a journal entry `--tags crew:pause`).

## Steps

1. **Crew record**: the lead runs `pair crew start` (`pair crew show` if it says the session is already in a crew), only on the user's order, from a session opened for the crew (it refuses otherwise): a crew never starts implicitly. Fallback when the installed CLI does not know `pair crew` (the lead of a PaiR whose CLI predates it, retex pair-ye5g): say so to the user, work without the crew record, and journal the setup with `--tags crew` (step 3); do not try to work around the missing command. Do not ask for a ticket: a crew can be launched only to dispatch work, and it records every ticket its sessions handle. When the user names a ticket for the crew, add `--epic <ID>`. Never create a ticket silently.
2. **start**: state the goal, then for each satellite: reuse an existing session first with `pair crew add <session> [--role <role>]` (enrols it and sets the cable), otherwise (`--model haiku|sonnet|opus` is for Claude crews, see Families) `pair session open <project> --model <haiku|sonnet|opus> --role <role> --message "<contract + task>"` (creates, cables AND enrols with its role). `pair journal ... --to <project> --auto-open` creates a session but does NOT enrol it (a merely cabled session is a source to query, not a crew member): follow it with `pair crew add`. Then send the task with `pair journal "<task>" --push action --to "<session>" --task "<short title, 80 chars>"` (see the Task title rule). `pair crew release <session>` removes a wrongly enrolled member (lead only, idempotent, deletes that session's crew data). Older CLI without `crew add`: `--auto-open` as before, the cable alone enrols. Same for a satellite in the lead's own project. Then set each new session's model (Models): Haiku for coders. Also open the audit satellite (Sonnet) with `pair session open <project> --model sonnet --message "<order>"` then `pair cable add`, NOT `--to <project> --auto-open`: when a session of that project already exists (the coder), `--auto-open` sends the order to it instead of creating a new one (observed on one project). For a satellite in the SAME repository, send the paths `.pair/crew-contract.md` (common) and `.pair/crew-contract-satellite.md` (its role) plus the lead's name instead of the pasted text (rule 44); the lead itself reads `.pair/crew-contract.md` and `.pair/crew-contract-lead.md` BEFORE its first order, and again at every resume (`/clear`, relay, `pair crew resume`). Give each satellite its role at opening (`pair session open ... --role <coder|auditor>`, or `pair crew role` right after), otherwise its badge stays AGENT. If `pair session open` answers "30 s timeout", the session may exist anyway: check `pair cable list` before any retry (retries created duplicates that only the opening lead can close). Name the satellite in the contract header, and append the project's environment facts (dev alias to a local dist, path variables to a local dependency, shared ports).
   **spawn**: as in `start`, for one task.
   **brief**: re-send the contract (after a rule change) to every satellite.
3. Journal the crew setup: `pair journal "Crew: lead <x>, satellites <y,z> with their model, auditor <a>, crew <crewId from pair crew start>, ticket <id if any>" --tags crew`.
4. Report to the user: who does what, then end with the waiting block.
