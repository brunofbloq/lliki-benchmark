Stage 3 of 6: content rendering and navigation.

Access rules (apply to this whole session):
- Work only in your session worktree (your current directory). The frozen read-only inputs are at inputs/.
- Do not open, list, search or read any other path: other directories under ~/Documents/work, other folders of the benchmark, other repositories, or any harness, private or results material.
- Do not read Orchestrator session history, transcripts, artifacts, or memories from other sessions. Do not search the web for project information.
- Use only the tools and records named in the working agreement (AGENTS.md in your worktree).


Your session worktree (current directory) is a git repository for this project. Read-only inputs are in inputs/ (requirements, design reference, wiki dataset).

Follow the working agreement in AGENTS.md (in your worktree).

Task: continue from the current state of your worktree. Implement the layout, navigation and design in the requirements:
- continuous scrolling of all content on one page (FR-02);
- the fixed right-hand hierarchical table of contents generated from the document structure, with main sections expanded to show subsections only when active;
- active section and subsection highlighting while scrolling;
- navigation to a section without a page reload and direct URL links to sections;
- the design requirements (section 4) and the responsive layout for small screens;
- the DOM hooks from the test contract for sections, the table of contents and the main container.

Search is not part of this stage.

Before you finish:
- Leave handover documentation for the next agent as described in AGENTS.md (in your worktree).
- Commit your work in your worktree with descriptive messages.
- End with a short final message that lists the files you changed and the checks you ran.
