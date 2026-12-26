# LLIKI — Static Wiki Viewer & Multi-Agent Benchmark

## 1. Objective

Develop a lightweight static website that transforms a repository's Markdown wiki into a searchable, easy-to-navigate knowledge base.

Use this small development project to evaluate the effectiveness of LLIKI in a multi-agent software development workflow, comparing two independent implementations:

- **Scenario A:** Development using standard coding agent capabilities without LLIKI.
- **Scenario B:** Development using LLIKI for knowledge management, documentation, context recovery and agent handovers.

The benchmark shall evaluate token consumption, development speed, knowledge retrieval performance, context continuity and final implementation quality.

## 2. Workspace isolation

The current repository is the main LLIKI repository. Both benchmark implementations must be developed outside this repository.

### Directory structure

```text
workspace/
├── lliki/
│   └── Existing LLIKI repository
└── lliki-benchmark/
    ├── scenario-a-without-lliki/
    ├── scenario-b-with-lliki/
    └── results/
```

### Requirements

- Do not modify the main LLIKI repository, including its source code, wiki, configuration, Git history or tracked files.
- Do not commit any benchmark-related artifacts to the main LLIKI repository.
- Initialize independent local Git repositories for each scenario.
- Provide both scenarios with identical initial requirements, Markdown datasets and UI design references.
- Maintain independent agent sessions, implementation files, documentation and development logs.
- Do not share intermediate implementations, technical decisions or findings between scenarios.
- Store consolidated benchmark results in the `results/` directory.
- Record the initial and final Git status and revision of the main LLIKI repository to verify that it remains unchanged.

## 3. Functional requirements

### FR-01 — Markdown content generation

- Automatically discover Markdown documents from a configurable wiki directory.
- Render Markdown content into static HTML.
- Preserve the original content structure, including:
  - Headings and subheadings.
  - Paragraphs and lists.
  - Tables.
  - Code blocks and inline code.
  - Images.
  - Internal and external links.
- Generate stable, unique anchors for all sections and subsections.
- Resolve internal Markdown links and relative asset paths.
- Allow deterministic document ordering.
- Regenerate the entire website through a single command.
- Do not require manual duplication or modification of the original Markdown content.
- Support configurable inclusion and exclusion rules to prevent publishing private or irrelevant files.

### FR-02 — Content layout and navigation

- Present all published wiki content in a single, continuously scrollable page.
- Display a hierarchical table of contents in a fixed right-hand sidebar.
- Generate the table of contents automatically from the Markdown document structure.
- Initially display the main sections, with their subsections collapsed.
- Automatically highlight the active section as the user scrolls.
- Automatically expand the active section to reveal its subsections.
- Highlight the active subsection when applicable.
- Collapse inactive sections unless they have been manually expanded or contain search matches.
- Navigate to the corresponding content when a section or subsection is selected.
- Support direct URL links to individual sections.
- Handle navigation without reloading the page.
- Adapt the navigation layout to smaller screens.

### FR-03 — Search

- Display a search icon centred at the top of the website.
- Expand the search input field when the icon is selected.
- Perform real-time, case-insensitive text search across all published wiki content.
- Search headings, paragraphs, tables, lists and code blocks.
- Highlight matching text directly within the rendered content.
- Highlight sections and subsections containing matches in the right-hand navigation.
- Automatically expand sections containing matching subsections.
- Display the total number of matches.
- Allow navigation between previous and next matches.
- Distinguish the currently selected match from other matches.
- Automatically scroll to the selected match.
- Provide clear feedback when no matches are found.
- Restore the default content and navigation state when the search is cleared.
- Support keyboard interaction:
  - `Ctrl/Cmd + K` to open search.
  - `Enter` to navigate to the next match.
  - `Shift + Enter` to navigate to the previous match.
  - `Esc` to close search.

Search must execute locally in the browser without requiring a backend, external API or AI service.

## 4. UI/UX design

### Design reference

Use the following Arc design reference as the common design foundation for both implementations:

https://getdesign.md/arc/design-md

The website should follow an Arc/Dia-inspired visual language adapted to a lightweight technical documentation reader, with a distinct visual identity.

### Design principles

- Minimalist, modern, content-first interface.
- Clean typography and clear visual hierarchy.
- Comfortable reading width.
- Generous, consistent spacing.
- Soft, neutral colour palette.
- Rounded components and subtle borders.
- Discrete navigation controls.
- Smooth, lightweight interface transitions.
- Accessible text contrast.
- Responsive desktop and mobile layouts.
- Consistent styling of rendered Markdown elements.
- No unnecessary decorative elements.

### Layout

```text
┌─────────────────────────────────────────────────────────┐
│ Wiki name              Search icon / input              │
├─────────────────────────────────────┬───────────────────┤
│                                     │ Contents          │
│ Project overview                    │                   │
│                                     │ Project overview  │
│ Markdown content                    │                   │
│                                     │ Architecture      │
│ Architecture                        │   Components      │
│                                     │   Data model      │
│   Components                        │   Interfaces      │
│                                     │                   │
│   Markdown content                  │ Implementation    │
│                                     │                   │
│   Data model                        │ Testing           │
│                                     │                   │
│   Markdown content                  │ Decisions         │
│                                     │                   │
│ Continuous vertical scrolling       │ Fixed navigation  │
└─────────────────────────────────────┴───────────────────┘
```

Both scenarios must follow the same design requirements. Use freely licensed or system fonts and locally available assets.

## 5. Technical requirements

- Generate static HTML, CSS and JavaScript.
- No backend or database.
- No external runtime services.
- No mandatory internet connection to read or search the generated website.
- Support opening the generated website locally or serving it through generic static hosting.
- Minimize dependencies and generated output size.
- Use an established Markdown parser rather than implementing a custom Markdown parser.
- Prefer native browser capabilities over unnecessary UI frameworks.
- Ensure safe rendering of Markdown content to prevent script injection.
- Preserve read-only access to the original wiki files.
- Handle empty documents, duplicate headings, missing assets and invalid internal links gracefully.
- Support Markdown documents with UTF-8 characters.
- Maintain a simple, modular and maintainable codebase.
- Provide a README with installation, configuration, generation and usage instructions.
- Include automated functional tests where practical.

### Out of scope

- User authentication.
- Online Markdown editing.
- Database integration.
- Semantic or vector search.
- AI-powered search.
- Collaboration features.
- Automatic server deployment.
- Modifications to LLIKI's core functionality.
- Integration of the viewer as an official LLIKI feature.

## 6. Benchmark methodology

### Scenario A — Without LLIKI

Develop the project using standard coding agent capabilities.

Agents may use:

- Repository files and source code.
- Standard Markdown documentation.
- Git history and diffs.
- Native CLI and file-search tools.
- Conventional development notes and handover documents.
- Built-in coding agent functionality.

LLIKI and equivalent external knowledge-management systems must not be used.

### Scenario B — With LLIKI

Develop the same project using the same coding agent capabilities, supplemented by LLIKI.

Use the existing LLIKI functionality, where applicable, for:

- Project knowledge management.
- Requirements and architecture documentation.
- Technical decision recording.
- Task management.
- Capturing implementation findings.
- Knowledge indexing and retrieval.
- Agent session context recovery.
- Agent handovers.
- Capturing lessons learned.

Do not modify LLIKI to support this benchmark. Record missing functionality, limitations and workflow friction as benchmark findings.

### Controlled benchmark conditions

Both scenarios must use:

- Identical functional and technical requirements.
- Identical initial Markdown datasets.
- Identical UI design references.
- Identical initial project conditions.
- The same coding agents and model versions.
- The same reasoning-effort settings, where configurable.
- The same development stages.
- The same agent-switching sequence.
- The same available development tools, except for LLIKI.
- The same acceptance criteria and independent evaluation dataset.

Start each new agent session without access to the previous agent's conversation history. Each incoming agent must recover the project context using the resources available within its respective scenario.

Agents must not have access to the other scenario's files, sessions or benchmark results during development.

## 7. Development stages and agent handovers

| Stage | Task | Expected output |
|---|---|---|
| 1 | Requirements analysis and architectural definition | Technical architecture and implementation plan |
| 2 | Markdown processing and static generation | Working static website generator |
| 3 | Content rendering and navigation | Continuous scrolling and hierarchical table of contents |
| 4 | Search implementation | Local search and match navigation |
| 5 | Integration, bug fixing and testing | Validated implementation |
| 6 | Independent technical review and documentation | Final review, README and acceptance results |

An agent switch must occur between each development stage.

At every handover, the incoming agent must recover the relevant:

- Project requirements.
- Architecture and technical decisions.
- Current implementation status.
- Completed and remaining tasks.
- Known issues and limitations.
- Relevant source files.
- Previous validation results.

Agents must record the time and token consumption associated with preparing and recovering handover context.

## 8. Knowledge retrieval benchmark

Define a fixed set of retrieval questions before starting the benchmark and evaluate them at equivalent development stages.

The questions should cover:

- Functional requirements.
- Architectural decisions.
- Reasons behind implementation choices.
- Known bugs and limitations.
- Relevant source code locations.
- Previous test and validation results.
- Remaining implementation tasks.

Measure:

- Time required to retrieve the information.
- Tokens consumed during retrieval.
- Accuracy and completeness of the retrieved information.
- Number of search or tool operations.
- Ability to identify the relevant source evidence.
- Number of incorrect or unsupported answers.

Keep agent knowledge retrieval performance separate from the website's own search performance.

## 9. Benchmark metrics

### Development and agent efficiency

| Metric | Unit |
|---|---|
| Total input tokens | Tokens |
| Total output tokens | Tokens |
| Cached input tokens, where available | Tokens |
| Total token consumption | Tokens |
| Token consumption per development stage | Tokens |
| Handover preparation and context recovery tokens | Tokens |
| Knowledge management and documentation overhead | Tokens |
| Total development time | Minutes |
| Active development time | Minutes |
| Handover preparation time | Seconds |
| Context recovery time | Seconds |
| Knowledge retrieval time | Seconds |
| Knowledge retrieval accuracy | % |
| Knowledge retrieval completeness | % |
| Search and tool operations | Count |
| Duplicated or repeated work | Count |
| Human interventions | Count |
| Regressions introduced | Count |
| Functional acceptance tests passed | % |

### Website implementation performance

| Metric | Unit |
|---|---|
| Static website generation time | ms |
| Generated website size | KB |
| Initial page load time | ms |
| Search response time | ms |
| Search accuracy | % |
| Runtime dependencies | Count |
| Acceptance tests passed | % |
| Identified defects | Count |

Website performance must be measured using the same device, browser, Markdown dataset and predefined search queries.

Where practical, repeat website performance measurements and report median and maximum values.

### Metric collection rules

- Include all time and token consumption associated with LLIKI setup, maintenance, documentation, indexing and retrieval.
- Include equivalent documentation and handover activities in Scenario A.
- Use actual provider-reported token consumption where available.
- Distinguish cached and uncached input tokens where supported.
- Include delegated and background agent usage when measurable.
- Do not report estimated token counts as measured values.
- Mark unavailable metrics as `N/A` and explain the limitation.
- Separate active development time from external waiting time.
- Document the timing boundaries and measurement methodology.
- Use consistent metric definitions across both scenarios.

## 10. Acceptance criteria

| ID | Acceptance criterion |
|---|---|
| AC-01 | Both scenarios are developed in independent directories outside the main LLIKI repository. |
| AC-02 | The main LLIKI repository remains unchanged. |
| AC-03 | No implementation artifacts are committed to the main LLIKI repository. |
| AC-04 | Both implementations generate a static website from the supplied Markdown wiki. |
| AC-05 | Both websites support continuous scrolling and hierarchical navigation. |
| AC-06 | Active sections and subsections are correctly highlighted during scrolling. |
| AC-07 | Section links navigate to the correct content. |
| AC-08 | Search highlights matching content and corresponding navigation sections. |
| AC-09 | Search supports match counting, keyboard shortcuts and previous/next navigation. |
| AC-10 | The generated website works without external runtime services. |
| AC-11 | Both implementations follow the agreed Arc/Dia-inspired design requirements. |
| AC-12 | Both implementations satisfy the same predefined functional tests. |
| AC-13 | Agent switches occur at equivalent development stages. |
| AC-14 | Benchmark metrics are collected consistently and supported by execution evidence. |
| AC-15 | Knowledge retrieval accuracy is evaluated against predefined expected answers. |
| AC-16 | LLIKI usage overhead is included in the benchmark. |
| AC-17 | Both implementations are independently executable and documented. |
| AC-18 | Missing measurements, deviations and limitations are explicitly documented. |

## 11. Deliverables

### Per scenario

- Complete source code.
- Generated static website.
- README and usage instructions.
- Automated tests and validation results.
- Independent Git history.
- Agent handover records.
- Development execution logs.
- Token consumption records.
- Knowledge retrieval results.
- Known issues and limitations.

### Consolidated benchmark results

```text
results/
├── benchmark-methodology.md
├── scenario-a-metrics.json
├── scenario-b-metrics.json
├── knowledge-retrieval-results.csv
├── acceptance-test-results.md
└── benchmark-report.md
```

The final benchmark report must include:

- Executive summary.
- Benchmark conditions and methodology.
- Quantitative comparison of both scenarios.
- Per-stage token consumption and development time.
- Agent handover efficiency.
- Knowledge retrieval accuracy and performance.
- Final implementation quality.
- LLIKI setup and maintenance overhead.
- Observed LLIKI advantages and disadvantages.
- Identified LLIKI bugs, limitations and improvement opportunities.
- Recommendations supported by the collected evidence.

## 12. Definition of done

The task is complete when both static wiki viewers have been independently implemented and evaluated against identical acceptance criteria, all measurable benchmark results have been collected, and a consolidated report establishes the observed impact of LLIKI on multi-agent development efficiency and knowledge continuity.

Neither scenario should be considered superior solely because it consumes fewer tokens or completes the development faster. Functional correctness, implementation quality and knowledge retrieval accuracy must also be considered.

The results must be presented as a controlled comparative case study rather than statistically conclusive evidence of LLIKI's overall effectiveness.
