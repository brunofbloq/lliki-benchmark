Stage 2 of 6: Markdown processing and static generation.

Your working directory /work is a git repository for this project. Read-only inputs are in /inputs/ (requirements, design reference, wiki dataset).

Follow the working agreement in /work/AGENTS.md.

Task:
1. Implement the generator described by the architecture and plan in /work, for the requirements in FR-01 and the technical requirements.
2. Provide the build command from the test contract: ./build.sh --wiki <dir> --out <dir>.
3. Scope for this stage: discovery, deterministic ordering, inclusion and exclusion rules, Markdown rendering of all listed elements, stable unique anchors, link and asset resolution, graceful handling of missing assets and invalid links, and safe rendering.
4. Navigation, the table of contents and search are not part of this stage.
5. Run the build against /inputs/wiki-dataset and check the output.

Before you finish:
- Leave handover documentation for the next agent as described in /work/AGENTS.md.
- Commit your work in /work with descriptive messages.
- End with a short final message that lists the files you changed and the checks you ran.
