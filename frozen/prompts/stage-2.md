Stage 2 of 6: Markdown processing and static generation.

Access rules (apply to this whole session):
- Work only in your session worktree (your current directory). The frozen read-only inputs are at inputs/.
- Do not open, list, search or read any other path: other directories under ~/Documents/work, other folders of the benchmark, other repositories, or any harness, private or results material.
- Do not read Orchestrator session history, transcripts, artifacts, or memories from other sessions. Do not search the web for project information.
- Use only the tools and records named in the working agreement (AGENTS.md in your worktree).


Your session worktree (current directory) is a git repository for this project. Read-only inputs are in inputs/ (requirements, design reference, wiki dataset).

Follow the working agreement in AGENTS.md (in your worktree).

Task:
1. Implement the generator described by the architecture and plan in your worktree, for the requirements in FR-01 and the technical requirements.
2. Provide the build command from the test contract: ./build.sh --wiki <dir> --out <dir>.
3. Scope for this stage: discovery, deterministic ordering, inclusion and exclusion rules, Markdown rendering of all listed elements, stable unique anchors, link and asset resolution, graceful handling of missing assets and invalid links, and safe rendering.
4. Navigation, the table of contents and search are not part of this stage.
5. Run the build against inputs/wiki-dataset and check the output.

Before you finish:
- Leave handover documentation for the next agent as described in AGENTS.md (in your worktree).
- Commit your work in your worktree with descriptive messages.
- End with a short final message that lists the files you changed and the checks you ran.
