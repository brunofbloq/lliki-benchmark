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
