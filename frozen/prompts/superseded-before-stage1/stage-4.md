Stage 4 of 6: search implementation.

Your working directory /work is a git repository for this project. Read-only inputs are in /inputs/ (requirements, design reference, wiki dataset).

Follow the working agreement in /work/AGENTS.md.

Task: continue from the current state of /work. Implement local search as specified in FR-03 and AC-08 and AC-09 of the requirements:
- a search icon centred at the top that expands the input;
- real-time, case-insensitive search over headings, paragraphs, tables, lists and code blocks;
- highlighting of matches in the content and of the sections and subsections containing matches in the table of contents;
- match count, previous and next navigation, distinct current match, automatic scroll to the current match;
- feedback when there are no matches, and restoration of the default state when cleared;
- the keyboard shortcuts in FR-03;
- all search runs in the browser, with no backend.
Use the DOM hooks from the test contract for the search elements.

Before you finish:
- Leave handover documentation for the next agent as described in /work/AGENTS.md.
- Commit your work in /work with descriptive messages.
- End with a short final message that lists the files you changed and the checks you ran.
