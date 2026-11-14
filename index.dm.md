---
title: "DocsMelogne"
order: 1
---

DocsMelogne is a fast, clean static documentation site generator built in Node.js and TypeScript.

:::tip
Get started quickly by checking out the [[Getting Started]] guide.
:::

## Features

- **No Rust, No Native Dependencies**: 100% portable pure Node.js + TypeScript engine.
- **Custom Syntax**: First-class support for callouts (`:::note`, `:::warning`, `:::tip`), `:::tabs`, `:::steps`, and `[[Page Title]]` cross-links.
- **Source Code Embedding**: `@embed path/to/file#region` inlines real code from source files with a "View source" link.
- **Build-Time Highlighting**: Powered by Shiki with zero client-side highlighting libraries.
- **Fast Full-Text Search**: Powered by MiniSearch, serialized to `search-index.json`.
- **Theme Separation**: Clean isolation between documentation engine and presentation theme.

## Architecture

Learn more about the pipeline in the [[Architecture & Design]] document.
