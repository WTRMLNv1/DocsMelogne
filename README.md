# DocsMelogne

DocsMelogne builds complete static documentation sites from `.dm.md` files. It includes nested sidebar groups, page navigation, an on-page outline, full-text search, code tabs, and reusable content components.

## Create a site

```sh
npx docsmelogne init my-docs
cd my-docs
npx docsmelogne dev
```

The starter site opens at `http://localhost:3000`. Edit its pages in `docs/`; the preview rebuilds as you save. Run `npx docsmelogne build` to generate the publishable `dist/` folder.

## Organize pages

DocsMelogne discovers `*.dm.md` files. Folders become collapsible sidebar groups. Add `index.dm.md` to a folder to set its visible group title and default collapse state.

```text
my-docs/
├── index.dm.md
├── docs/
│   ├── index.dm.md
│   ├── getting-started/
│   │   ├── index.dm.md
│   │   └── install.dm.md
│   └── components.dm.md
├── docsmelogne.toml
└── theme/
```

Use page frontmatter to configure its title and sidebar entry:

```yaml
---
title: Installation
order: 2
sidebar_label: Install
icon: SettingsRegular
---
```

`sidebar_position` overrides `order`. Set `sidebar_collapsed: true` on a folder index to start its group closed, or `sidebar_button: true` to style a page link as an action. Only icons from the built-in Fluent UI React icon set are emitted.

Search is enabled by default and runs entirely in the browser. It indexes page introductions and sections with deep links, headings, code, navigation breadcrumbs, and page keywords. Search starts loading when the search field is first focused. Press `Ctrl K` or `/` to open it; use arrows, Enter, and Escape to navigate results.

Add search metadata to page frontmatter:

```yaml
---
search: true
search_keywords: [login, sign in, sso]
search_boost: 2
version: v2
lang: en
---
```

Set `search: false` to exclude a page. Add `{search=false}` after a heading to exclude that section, or wrap HTML content in an element with `data-search-ignore`. `search_keywords` adds aliases to every record on the page, and `search_boost` changes their ranking.

An optional `search-extra.json` at the project root adds records for API entries or external URLs:

```json
[
  { "url": "https://example.com/api", "page": "External API", "text": "API reference", "keywords": ["reference"] }
]
```

## Components

Use standard Markdown for headings, links, lists, tables, and code fences. DocsMelogne adds callouts, tabs, steps, and rich blocks:

````md
:::tip icon="LightbulbRegular" A helpful tip
Add a short note for the reader.
:::

:::cards
:::card icon="BookOpenRegular"
### Icon card
Add a link or a short explanation.
:::
:::card image="/images/guide.jpg" alt="A mountain lake"
### Image card
Images can lead into a new section.
:::
:::

:::accordion Common questions
:::item Can I use my own domain?
Yes. The output is a static site you can host anywhere.
:::
:::

:::expandable More detail
Put longer, optional content here.
:::

:::codegroup
:::code npm
```bash
npm install my-package
```
:::
:::code pnpm
```bash
pnpm add my-package
```
:::
:::

:::columns
:::column icon="RocketRegular"
### Column one
Write a concise explanation.
:::
:::column
### Column two
Compare a second idea.
:::
:::

:::frame Preview
Place a short example or embedded content in a titled frame.
:::

:::fields
:::field "Project name" type="text" value="my-docs"
:::
:::

:::tree
- docs/
  - getting-started.dm.md
  - components.dm.md
:::
````

Code tabs have a copy button.

## Configuration

```toml
name = "My Docs"
accent = "#62c7a2"
theme = "theme"

[search]
enabled = true
heading_levels = [2, 3, 4]
max_text_length = 2000
index_code = true
exclude_paths = ["/changelog/**"]

[search.synonyms]
login = ["sign in", "sign-in"]
```

Search options default to those shown. Heading levels control section records, `max_text_length` caps stored snippets while token indexes preserve matching, and `index_code` toggles code-block matching. Synonyms are expanded at query time. Each version and language combination receives a separate content-hashed JSON index. Builds are deterministic. Extend the layout and styles in `theme/`; the search UI can be replaced while keeping the same index schema.

The generated site includes static HTML pages, copied theme assets, a sitemap, a 404 page, and the hashed search index. It has no server dependency at runtime.
