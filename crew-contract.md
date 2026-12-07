<!-- pair-template: 0.56.0-latest prod -->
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
- Unverified hypothesis: ask early for real data (the user's trace, DOM, log, store) instead of chaining guesses. Before a 2nd hypothesis: a minimal uncommitted probe, one real event read, probe removed in the same pass (one event once showed a false red after three failed guesses).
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
9. Context (Claude status line, Codex rollout, Vibe screen footer; 400 k in auto, not 1 M): after each commit, read it (`pair session stats`; `n/a` = manual relay, resume file now) and start your own relay (lead: via a relayer, see its role file); the engine also reminds at 60 %, lead included.
- End of ticket above 40 %, or mid-ticket above 60 %: /pair-continue-task, then --push info to the lead "ready: <file>" as the LAST action of the turn (sent mid-work, it leaves the relay /clear queued), and stop.
- Also check BEFORE each batch: if it will not fit in the remaining context with tests, verification and commit, write the resume file now instead of starting it.
- Before stopping, re-read the incoming journal since each question you asked and copy the replies received into the resume file.
- The resume file and the tools it cites live in .temp/, never in the session scratchpad (lost on disk cleanup). It OPENS with a section « Regles utilisateur durables »: every lasting rule the user gave (behavior, way of working), in the user's words, carried from one resume file to the next.
14. Background tasks: a background command no longer useful is stopped (kill it) in the same turn; at each commit or relay, list your background tasks and kill the orphans.
- Orphan processes: after EACH vitest, tsc or build run, and before any `/clear` or relay, list your own processes (`pgrep -fl vitest`, same for tsc and the build tool) and kill them; the resume file carries the line « processus: aucun » before `ready`.
- Never a recursive search in .temp/ (Chrome profiles, captures): target the .md files, exclude chrome-*.
23. Session and tools: never `/clear` a session not enrolled in the crew (`pair crew status`). A reka menu opens only on a real click (`Input.dispatchMouseEvent`), never a JS `.click()`. An orphan `.git/index.lock` is reported to the lead, never deleted.
40. Never end a turn with work left: a long measurement runs in the foreground by batches; a waiting block only when no work is left: a session ending its turn on one while work remains reads as idle and may sleep for an hour.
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
