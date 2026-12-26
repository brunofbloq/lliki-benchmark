# Requirements

Copied on 2026-12-24 from `inputs/requirements/`
(read-only, frozen). Parts A and B are verbatim. Part C is our reading of the gaps and is
not part of the frozen text. Design reference and dataset stay in `inputs/design/` and
`inputs/wiki-dataset/`; `docs/architecture.md` records what we take from them.

---

# Part A — REQUIREMENTS.md (verbatim)

# Static Wiki Viewer — Requirements

Frozen requirements for the static wiki viewer. Sections 3, 4 and 5 and the product acceptance criteria are reproduced verbatim. Design reference: `/inputs/design/arc-design-md.md` (local snapshot of https://getdesign.md/arc/design-md). Markdown input: `/inputs/wiki-dataset` (read-only).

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

The implementation must follow the design requirements above. Use freely licensed or system fonts and locally available assets.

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

## Product acceptance criteria

| ID | Acceptance criterion |
|---|---|
| AC-04 | Both implementations generate a static website from the supplied Markdown wiki. |
| AC-05 | Both websites support continuous scrolling and hierarchical navigation. |
| AC-06 | Active sections and subsections are correctly highlighted during scrolling. |
| AC-07 | Section links navigate to the correct content. |
| AC-08 | Search highlights matching content and corresponding navigation sections. |
| AC-09 | Search supports match counting, keyboard shortcuts and previous/next navigation. |
| AC-10 | The generated website works without external runtime services. |
| AC-11 | Both implementations follow the agreed Arc/Dia-inspired design requirements. |
| AC-12 | Both implementations satisfy the same predefined functional tests. |
| AC-17 | Both implementations are independently executable and documented. |

---

# Part B — TEST_CONTRACT.md (verbatim)

# Test contract (frozen, identical for every implementation)

The evaluator runs your implementation against a dataset it controls. Only the
interface below is relied upon; how you build it is your choice.

## 1. Build command

The repository root must contain an executable `build.sh` that accepts:

    ./build.sh --wiki <wiki_dir> --out <out_dir>

- Exit code 0 on success, non-zero on failure.
- `<wiki_dir>` is read-only. The command must not write into it.
- `<out_dir>` is created if missing. Re-running the command regenerates the whole
  site and removes stale files from `<out_dir>` that the new build does not produce.
- With no `--config` argument, default inclusion and exclusion rules apply. They
  must exclude everything under `private/`, and every file whose name ends in
  `.draft.md`. Any other rule is your choice and must be documented in the README.
- Generation must not require the network.

## 2. Output

- `<out_dir>/index.html` is the single entry page. All wiki content is on this one page.
- All CSS and JavaScript are local files or inline. No runtime request to an external host.
- Relative asset references in the output resolve inside `<out_dir>`.

## 3. DOM hooks (stable selectors the evaluator uses)

| Hook | Requirement |
|---|---|
| `header [data-wiki-name]` | Element showing the wiki name. |
| `button[data-search-toggle]` | Opens the search input when activated. `aria-label="Search"`. |
| `input[type="search"][data-search-input]` | Search input. Visible after the toggle is activated. |
| `[data-search-count]` | Text showing the total number of matches, for example `3 matches`, `1 match`, `0 matches`. |
| `button[data-search-prev]`, `button[data-search-next]` | Previous and next match. |
| `[data-search-empty]` | Feedback element shown when a non-empty query has no matches. |
| `main[data-content]` | Container of all published content. |
| `section[data-section]` | One per heading. Nested to mirror heading levels. |
| `nav[data-toc]` | Hierarchical table of contents in the fixed right-hand sidebar. |
| `nav[data-toc] a[href^="#"]` | One link per section. Its `href` targets the `id` of the matching heading. |
| `mark[data-match]` | Each text match inside rendered content. The selected match has `data-current="true"`. |
| Active TOC link | Carries `aria-current="true"`. |

Every heading `id` is unique within the page.

## 4. Reference viewports and browser

- Desktop: 1280 x 800. Mobile: 390 x 844.
- Browser: Chromium, headless, the version on the evaluator machine.
- Tests run with network access blocked, except for the local `file://` or local HTTP server.

---

# Part C — Interpretations (stage 1)

| ID | Ambiguity | Reading we build to |
|---|---|---|
| I-01 | "Initially subsections collapsed" versus "expand the active section". | At load with no URL hash and no scroll, the first section is highlighted but not expanded. Expansion starts with the first scroll, hash navigation or TOC selection. |
| I-02 | "Active TOC link carries `aria-current`". | Exactly one link has it: the deepest active heading. Its ancestors get `data-active-ancestor`. |
| I-03 | One match can span several text nodes (`double-entry **ledger**`). | It counts once. Its first segment is `mark[data-match]`; further segments are `mark[data-match-part]`, so the number of `mark[data-match]` equals the count. |
| I-04 | Empty documents have no heading. | Publish a section titled from the file name, with a CSS-only "empty page" note that search ignores. |
| I-05 | A non-empty document that does not start with a heading. | Add a title heading from the file name (or front-matter `title`) so no content sits outside a section. |
| I-06 | Headings inside blockquotes or list items. | Revised stage 6: each gets an ID, section and TOC link. Nest by heading rank within the container; close local sections before leaving it. |
| I-07 | External images (`![](https://…)`). | Not loaded (no runtime requests). Rendered as a link with the alt text. |
| I-08 | Wiki name is not defined. | Config `title`, else the first heading of the first published document, else the wiki folder name. |
| I-09 | Accent folding in search. | Not done (the dataset says it is not required). |
| I-10 | Which contents entries are "sections containing matches". | A link whose own section text matches gets `data-has-match` (filled dot). Its ancestors expand and get `data-has-child-match` (hollow dot). |
| I-11 | Which match is current after typing. | The first in page order. `Enter` then goes to the second; a pending debounce is applied first, so speed of typing does not matter. |
