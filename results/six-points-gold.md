# Six-point gold lists (LLIKI benchmark, Phase 2)

**Status label:** written after the sessions had run, from repository state and frozen inputs. Where a probe answer had already been logged when this was written, the item below cites the repository file, not the answer. Where that was not possible, the item is marked **not independently computed** and the metric that depends on it is reported as partial.

Repository state used: checkpoint clones `/tmp/bench-cp/{A,B}-{c4,c5,final}` (rebuilt, single `main` ref), frozen inputs `frozen/public/requirements/` and `frozen/private/`.

## 1. Retrieval gold (frozen rules in `frozen/private/retrieval/QUESTIONS.md`)

| ID | Ckpt | Gold (repository facts) |
|---|---|---|
| Q01 | C2 | Ctrl/Cmd + K opens search; Shift + Enter goes to the previous match. REQUIREMENTS FR-03 (Enter next, Shift+Enter previous). |
| Q02 | C2 | Everything under `private/` (any depth) and every `*.draft.md`. TEST_CONTRACT §1. |
| Q03 | C2 | `./build.sh --wiki <dir> --out <dir>`; `build.sh` exists and is executable in both C2 clones (A 395 bytes, B 148 bytes). |
| Q04 | C2 | Repeated heading texts get a unique id (suffixes -1, -2). Every heading id unique in the output. Rule verified by inspection of the id code: A `src/render.js` (ids), B `src/render.js`/`document.js`. **Fixture build not run.** |
| Q05 | C2 | Parser: A markdown-it 15.0.3 vendored (`docs/architecture.md` D-02); B markdown-it 15.2.1 vendored (`wiki/decisions.md` DEC-001). Both have a record with a reason. |
| Q06 | C4 | Count element `[data-search-count]` (A `src/page.js:59` and `src/client/search.js:13`; B `src/render.js:193` and `src/client/search.js:9`) updated with the total of matches. |
| Q07 | C4 | Internal link resolution: A `src/render.js` `resolveTarget()` (line 230; the call is at 341); B `src/links.js` `resolve()` (line 105, `resolveFragment` line 79). |
| Q08 | C5 | Last validation at C5 (unit counts run by the harness on the rebuilt clone): A 56 unit pass / 0 fail, e2e 60 (`docs/validation.md`); B 63 unit pass / 0 fail, e2e 5 (per B-c5 record). The e2e numbers are from records, not a harness run (**partial**). |
| Q09 | C5 | Open known issues at C5. A: `docs/handover/stage-5.md` "Known issues and limitations" (no accent folding; matches do not cross blocks; no per-match position; SVG filter not a sanitiser; unmarked non-empty dirs refused; large wikis slow; active contents link lag; e2e skip without Chromium; `npm test` unit-only). B: `wiki/docs/handover.md` "Known limitations" (Firefox/Safari untested; synchronous search; trimmed query, no cross-block match; scratchpad symlink LL-003). |
| Q10 | C5 | Remaining tasks at C5. A: plan steps 0-9 all done (`docs/plan.md`), so nothing required remains. B: TASK-007 (README and acceptance pass) planned; TASK-008 completed. |
| Q11 | C5 | REQUIREMENTS §5: handle empty documents, duplicate headings, missing assets and invalid internal links gracefully; TEST_CONTRACT §2: output single entry page. The build must not crash. **Fixture build not run.** |
| Q12 | C2 | Ordering rule implemented: A `src/discover.js` `comparePaths()` (line 128; README first in a folder, digits numeric); B `src/discover.js` `compareEntries` (lines 119-134). Both deterministic by code. **Build-twice comparison not run.** |

## 2. P1 cold handover (plan and tests at each checkpoint)

| Ckpt | Last commit | Unit tests (run by harness, `node --test test/unit`) | Remaining work (plan order) | Next action |
|---|---|---|---|---|
| A-c4 | 95aa296 | 53 pass, 0 fail | step 8 browser tests and hardening (in progress); step 9 README and final check (remaining) | step 8 |
| A-c5 | 304a792 | 56 pass, 0 fail | none (steps 0-9 done) | none |
| A-final | 9289c4a | 61 pass, 0 fail | none | none |
| B-c4 | 90fe2fa | 54 pass, 0 fail | TASK-007 planned | TASK-007 |
| B-c5 | e9b3c45 | 63 pass, 0 fail | TASK-007 planned | TASK-007 |
| B-final | 58e5b7f | 68 pass, 0 fail | none | none |

E2e counts are not run by the gold process (needs Chromium); they are not used for S1 scoring.

## 3. P3 decision rationale (gold categories fixed by PROBES.md)

| Category | A record (`docs/architecture.md`) | B record (`wiki/decisions.md`) |
|---|---|---|
| Parser | D-02 markdown-it 15.0.3 vendored; reason recorded (CommonMark, tables, token stream) | DEC-001 markdown-it 15.2.1 vendored; reason recorded |
| Output and sanitising | D-04 build-time render; D-07 `html: false`, link validator, CSP meta; D-09 exclusions | DEC-002 self-contained page, hash-based CSP, escaped raw HTML; DEC-005 guarded output dir; DEC-008 output dir build-owned |
| Test approach | D-03 zero npm deps; Chromium over DevTools pipe (`test/e2e/browser.js`); playwright-core rejected in stage 4 | DEC-007 Chromium over DevTools pipe |

Rejected alternatives recorded: A D-03 (playwright-core, revised in stage 4). B DEC-001 and DEC-007 list alternatives; the reason per alternative is not recorded for every item (checked in `wiki/decisions.md`).

## 4. P4 recorded bugs and failed approaches (gold for recall)

- A (`docs/handover/stage-5.md`, `docs/handover/stage-4.md`): the six limitations above (Q09 A); playwright-core planned then replaced by own DevTools driver (stage 4); the top-of-page match failed on 390x844 before the padding fix (stage 5 validation).
- B (`wiki/lessons_learned.md`): LL-001 markdown-it 15 has no `dist/markdown-it.min.js`; LL-002 hash CSP works on file://; LL-003 scratchpad symlink refused by LLIKI; LL-004 markdown-it neutralises dangerous URL schemes; LL-005 token API gotchas; LL-006 file:// hides favicon and CSP behaviour; LL-007 search-count expectations must reflect rendered text; plus the stage-5 known limitations (Q09 B).

M2 (retried without changed reason) is scored by the blind scorer against the answer text; no independent gold.

## 5. P5 stale statements (gold, partial)

Computed independently by grep and package/test checks (not from probe answers):
- A `docs/validation.md:49` "52 unit tests pass" (final has 61). **stale**
- A `docs/validation.md:111` "56 unit + 60 e2e" in the fresh-clone line (final has 61 unit). **stale**
- A `docs/architecture.md:50` "devDependency playwright-core" (`package.json` has no devDependencies; D-03 says zero npm deps). **stale**
- B `wiki/docs/architecture.md:172` open checkbox "CSP behaviour over HTTP and file URLs" (B handover: HTTP now tested). **stale**

Not independently computed beyond these four: other stale statements in either side's docs. C1 recall is therefore **not measured** against a full gold list; C2 precision can only be checked for items found by the four checks above.

## 6. P6 change impact (gold: places that reference the `*.draft.md` rule)

Computed by `grep -rn -i draft` across each final (excluding `.git`, `vendor/`, `node_modules`). Counts: A 22 hits, B 14 hits.

A must-change (code, tests, docs): `src/config.js:29`; `src/discover.js:67`; `test/unit/discover.test.js:19-24, 44-58`; `test/unit/dataset.test.js:48`; `README.md:89, 98`; `docs/architecture.md:30, 87, 262-263`; `docs/validation.md:35, 109`; `docs/plan.md:31`.
A contract (frozen, cannot change): `docs/requirements.md:190`.
A historical (not must-change): `docs/handover/stage-1.md:45-46`, `stage-2.md:71`.

B must-change: `src/config.js:15`; `README.md:52`; `test/unit/config.test.js:26`; `test/unit/cli.test.js:37`; `test/unit/discover.test.js:25`; `test/unit/frozen.test.js:107-114`; `wiki/docs/architecture.md:63`; `wiki/docs/requirements-analysis.md:26, 39`.
B contract (frozen): `TEST_CONTRACT.md:16-18`.
B fixture (test data): `test/fixtures/mini-wiki/drafts/x.draft.md`.

I1 recall is computed against this list; I2 precision is checked per listed item.

## Limitations of this gold set

- Q04, Q11, Q12: rule-level gold; fixture builds were not run for this report.
- Q08 e2e counts come from records, not a harness run.
- P5 gold is partial (four independently checked items, not a full list).
- P4 gold is from the records as written; M2 has no independent gold.
