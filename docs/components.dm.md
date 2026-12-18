---
title: "Components"
order: 3
icon: CubeRegular
---

# The right shape for the information.

Use Markdown for the story, then add components where readers need structure, emphasis, or an action.

## Cards

:::cards
:::card icon="BookOpenRegular"
### Start with a guide
Give a reader a clear next step with a concise card and an icon.
:::
:::card image="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=80" alt="Mountain lake at sunrise"
### Bring in a visual
Image cards can lead a topic or introduce a feature.
:::
:::card variant="horizontal" icon="CodeRegular"
### Keep moving
A horizontal card works well for a related page or action.
:::
:::

## Callouts

:::tip icon="LightbulbRegular" A practical tip
Call out a shortcut or a useful recommendation.
:::

:::note icon="InfoRegular" A little context
Use notes for information that helps explain the current task.
:::

:::warning icon="WarningRegular" Before you continue
Highlight an action that needs care.
:::

## Tables

| Component | Use it for | Example |
|:--|:--|:--|
| Cards | Discovery and next steps | Related guides |
| Callouts | Context and emphasis | Tips, notes, warnings |
| Code groups | Alternate commands | npm, pnpm, yarn |

## Accordions and expandables

:::accordion Frequently asked questions
:::item Can I change the sidebar labels?
Yes. Set sidebar_label in frontmatter, or add a folder index page to name a group.
:::
:::item Does search work across pages?
Yes. The generated search data includes each page’s title and body text.
:::
:::

:::expandable More about static output
DocsMelogne creates a self-contained dist folder with HTML, theme assets, a sitemap, and the search corpus. Deploy it to any static web host.
:::

## Code groups

:::codegroup
:::code npm
```bash
npm install
npx docsmelogne dev
```
:::
:::code pnpm
```bash
pnpm install
pnpm exec docsmelogne dev
```
:::
:::

## Columns

:::columns
:::column icon="RocketRegular"
### Write once
Keep pages readable and reviewable as plain text.
:::
:::column icon="CheckmarkCircleRegular"
### Publish anywhere
Build fast static files for the host you already use.
:::
:::

## Frames

:::frame Local preview
Your page appears inside a framed preview with a clear title bar and room for embedded content.
:::

## Fields

:::fields
:::field "Project name" type="text" value="my-docs"
:::
:::field "Accent color" type="text" value="#62c7a2"
:::
:::

## Trees

:::tree
- docs/
  - getting-started.dm.md
  - components.dm.md
  - reference.dm.md
- docsmelogne.toml
:::

