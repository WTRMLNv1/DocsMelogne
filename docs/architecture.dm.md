---
title: "Architecture & Design"
order: 5
icon: BookQuestionMarkRegular
---

# A short path from source to site.

Fieldnotes pages are discovered, parsed, and rendered into static HTML. The result is a small set of files that can be hosted on any static web server.

## The build pipeline

:::steps
1. **Discover** — find .dm.md pages while respecting .gitignore.
2. **Parse** — read frontmatter, resolve cross-links, and render Markdown extensions.
3. **Highlight** — convert fenced code and embedded examples with Shiki.
4. **Connect** — build navigation, pagination, and the full-text search index.
5. **Render** — apply the Nunjucks theme to each page.
6. **Write** — emit HTML, assets, a 404 page, sitemap, and search data.
:::

## A familiar project shape

<div class="file-tree"><div>▾ <b>your-project/</b></div><div class="indent">▾ <b>docs/</b></div><div class="indent-2">◦ introduction.dm.md</div><div class="indent-2">◦ guide.dm.md</div><div class="indent">▾ <b>theme/</b></div><div class="indent-2">◦ layout.njk</div><div class="indent-2">◦ assets/</div><div class="indent">◦ docsmelogne.toml</div></div>

## Why static output?

The generated pages do not need a database or server-side runtime. Search runs in the browser, and each document is plain HTML that works with ordinary static hosting.

:::tip Keep your theme close
A theme is just a small set of Nunjucks templates and static assets. Tune the colors and layout without touching your source pages.
:::

## What goes into dist?

| File | Purpose |
|:--|:--|
| index.html | The home page |
| docs/…/index.html | One page per document |
| search-index.json | Search data for the site |
| sitemap.xml | A list of generated pages |
| 404.html | A helpful missing-page screen |

