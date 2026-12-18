---
title: "Getting Started"
order: 2
icon: RocketRegular
---

# From source files to your first docs site.

DocsMelogne builds a static site from plain-text .dm.md pages. You can use the starter project as-is, or add it to an existing repository.

## Preview locally

```bash
npx docsmelogne dev
```

The local preview watches your pages and theme, rebuilds on save, and refreshes the browser.

## Write a page

Create a file in docs/ with frontmatter for its title and position:

```md
---
title: "API keys"
order: 3
icon: SettingsRegular
---

# Keep credentials safe.

Your content goes here.
```

## Build for publishing

:::steps
1. **Write** — add Markdown and DocsMelogne components to your pages.
2. **Preview** — run the local server and follow each link in the site.
3. **Build** — generate static HTML, search data, and theme assets.
4. **Publish** — upload the generated dist folder to your static host.
:::

:::tip Keep pages together
Use a folder index page to create a named, collapsible sidebar group. Give each page an icon with a Fluent icon name such as BookRegular or SettingsRegular.
:::

