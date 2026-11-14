---
title: "Architecture & Design"
order: 4
---

DocsMelogne processes documentation through a structured 6-stage pipeline.

## 1. Discovery
Discovers all `*.dm.md` files while strictly respecting `.gitignore`.

## 2. Parsing & Custom Syntax
Uses `markdown-it` and `gray-matter` with plugins for callouts, tabs, steps, wikilinks, and embeds.

## 3. Shiki Syntax Highlighting
All fenced code blocks and embedded code snippets are highlighted at build time.

## 4. Navigation & Pagination
Builds a hierarchical tree from folder structure and computes linear pagination links (`prev` / `next`).

## 5. MiniSearch Indexing
Extracts plain text content and emits a high-performance MiniSearch index to `dist/search-index.json`.

## 6. Static Site Generation
Renders each page via Nunjucks (`theme/layout.njk`), copies theme assets, and generates `404.html` and `sitemap.xml`.
