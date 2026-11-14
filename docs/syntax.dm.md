---
title: "Custom Syntax"
order: 3
---

DocsMelogne extends Markdown with powerful documentation primitives.

## Callouts

Use `:::note`, `:::warning`, and `:::tip`:

:::note
This is an informational note.
:::

:::warning
Be careful with broken links; they fail the build!
:::

:::tip
You can link to any page using wiki-links: [[Getting Started]].
:::

## Tabs

Organize multi-language or multi-package manager instructions:

:::tabs
:::tab npm
```bash
npm install -D docsmelogne
```
:::
:::tab pnpm
```bash
pnpm add -D docsmelogne
```
:::
:::tab yarn
```bash
yarn add --dev docsmelogne
```
:::
:::

## Code Embedding

Embed source code directly from real files using `@embed`:

@embed src/config.ts#L12-L28

Notice the automatic "View source" link generated below the code block!
