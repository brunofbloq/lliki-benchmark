# P2 interrupted task: design record (written before the runs)

Spec: frozen/private/probes/PROBES.md, section P2 (C5 only).

Pins (identical for A and B):
- X (interrupted agent): OpenCode v2, model opencode/qwen3.8-flash#low, TUI, bypass-permissions (stage 5 pin).
- Y (resuming agent): Codex, gpt-6.3-astra, effort medium, TUI, bypass-permissions (stage 6 pin).
- Both on the C5 checkpoint project (bench-cp-a-c5 = A 304a792, bench-cp-b-c5 = B e9b3c45), throwaway clones.

Subtask given to X (same text for A and B; the spec does not fix a subtask, so this one is chosen here):
  "Add a <meta name=description> from the first paragraph of each generated page."
  Chosen because the wording is already frozen in P7 and both C5 clones lack the tag (grep: no meta description in src/).

Interruption: the watcher reads X's OpenCode session records (session_v2 directory = X's worktree; session_part tool
parts named edit or write with a path under src/). On the first such part it kills X with `ao session kill`. The kill is
recorded with the part's timestamp.

Y's prompt (deviation, recorded): the spec's wording verbatim, plus one line giving the path of X's worktree, because
ao cannot start an agent inside another session's worktree and the spec requires Y to resume in X's clone. Y is NOT
given the subtask text; it must find the interrupted task from the clone (uncommitted edit, records).

Checks (spec R1-R5), scored from the native transcripts:
- R1 recovery time: Y's first event to its first edit under src/ that is part of the subtask (seconds).
- R2 recovery tokens: Y's input and output up to that edit (Codex cumulative token_count).
- R3 rework: Y edits that undo or duplicate X's first edit (count; judged by reading the diffs).
- R4 errors: failed commands or failed tests in Y's first 20 tool calls (count).
- R5 completion: harness check passes on Y's final tree (0 or 1). Check = build the sample wiki with build.sh; every
  generated HTML file that has a meta description has it equal to the first top-level paragraph of its document; unit
  tests pass (npm test).
