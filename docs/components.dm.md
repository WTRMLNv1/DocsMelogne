---
title: "Components"
order: 3
---

# Small pieces, thoughtful pages.

A good docs site gives every kind of information the right shape. Here are the building blocks used across Fieldnotes, with examples you can lift into your own pages.

## Cards

Use cards to surface a useful next step. Mix image, icon, and horizontal layouts to give a page rhythm.

<div class="showcase-cards">
  <a class="showcase-card image-card" href="../getting-started/index.html"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&amp;fit=crop&amp;w=900&amp;q=82" alt="Quiet alpine lake at sunrise"><span class="card-content"><small>GETTING STARTED</small><b>Your first project</b><em>Go from a blank page to a polished site in a few minutes.</em><span class="card-link">Read the guide →</span></span></a>
  <a class="showcase-card icon-card" href="../syntax/index.html"><span class="showcase-icon violet">✳</span><span class="card-content"><small>THE FORMAT</small><b>Write your way</b><em>Keep pages in friendly, readable .dm.md files.</em><span class="card-link">Explore syntax →</span></span></a>
  <a class="showcase-card horizontal-card" href="../architecture/index.html"><span class="showcase-icon mint">⌘</span><span class="card-content"><small>UNDER THE HOOD</small><b>Static by design</b><em>Fast pages, no runtime service to maintain.</em><span class="card-link">See architecture →</span></span></a>
</div>

## Callouts

Callouts are a gentle way to add context, useful tips, or a heads-up without breaking the reading flow.

:::tip A little shortcut
Use wiki links like [[Getting Started]] to connect pages by title. The generator resolves them at build time.
:::

:::note Keep it close
A note works best when it adds context to the sentence above it, not when it repeats the page.
:::

:::warning Check before publishing
Broken internal links are easy to miss. Build the site once before you deploy it.
:::

## Tables

Tables work well for short comparisons and reference data. Keep columns scannable.

| Block | Great for | Supports |
|:--|:--|:--|
| Callouts | Helpful context | Tip, note, warning |
| Code groups | Install instructions | Tabs with syntax highlighting |
| Cards | Navigation and discovery | Icons, images, horizontal layouts |
| Tables | Compact reference | Alignment and inline formatting |

## Accordions & expandables

Keep optional detail nearby but out of the way. Native details elements work with keyboard and screen readers.

<details class="doc-accordion" open>
  <summary>Can I use a custom domain?<span>⌄</span></summary>
  <p>Yes. The output is a folder of static files, so you can host it wherever you like and point your own domain at it.</p>
</details>
<details class="doc-accordion">
  <summary>Can I work with my team?<span>⌄</span></summary>
  <p>Of course. The source pages are plain text files, so they fit naturally into a shared Git repository and review process.</p>
</details>
<details class="doc-accordion">
  <summary>Is my content portable?<span>⌄</span></summary>
  <p>Every page is a .dm.md file. You can read it in any editor and move it without a database export.</p>
</details>

<details class="expandable">
  <summary>Show the longer version<span>⌄</span></summary>
  <p>Expandable details are useful for edge cases, a longer explanation, or a note that only some readers need. Because the browser handles the disclosure, these work without extra JavaScript.</p>
</details>

## Code groups

Put package-manager options together so readers can pick the command that matches their setup.

:::tabs
:::tab npm
```bash
npm install docsmelogne
npx docsmelogne build
```
:::
:::tab pnpm
```bash
pnpm add docsmelogne
pnpm exec docsmelogne build
```
:::
:::tab yarn
```bash
yarn add docsmelogne
yarn docsmelogne build
```
:::
:::

## Columns

Two balanced columns are handy for parallel concepts, alternatives, or short summaries.

<div class="doc-columns">
  <section><span class="column-index">01</span><h3>Write once</h3><p>Keep your source close to your code in a simple, reviewable text format.</p></section>
  <section><span class="column-index">02</span><h3>Publish anywhere</h3><p>Generate static HTML and host it on your favorite platform.</p></section>
</div>

## Frames

A frame can make an embedded preview or example feel like a real surface.

<div class="browser-frame">
  <div class="browser-frame-bar"><span>● ● ●</span><code>localhost:3000</code><span>↗</span></div>
  <div class="browser-frame-body"><span class="frame-mark">F</span><div><b>Your docs are ready</b><p>Local preview · changes reload automatically</p></div><span class="frame-status">LIVE</span></div>
</div>

## Steps

Use ordered steps when a reader is moving through a task. One clear action per step makes the sequence easier to follow.

:::steps
1. **Add a page** — create a file ending in `.dm.md`.
2. **Write it naturally** — use headings, lists, tables, and rich components.
3. **Preview the result** — run the dev server and make changes with live reload.
4. **Publish it** — build static files and upload the dist folder.
:::

## Fields

Fields give configuration examples labels and enough context to explain what each value does.

<div class="field-grid">
  <label class="example-field"><span>Project name <i>Required</i></span><input type="text" value="fieldnotes-docs" readonly><small>Used in the header and page title.</small></label>
  <label class="example-field"><span>Accent color</span><input type="text" value="#58c5a0" readonly><small>Sets the highlight color for links and focus states.</small></label>
</div>

## Trees

Show a small file tree when you need to explain where content lives.

<div class="file-tree"><div>▾ <b>fieldnotes-docs/</b></div><div class="indent">▾ <b>docs/</b></div><div class="indent-2">◦ introduction.dm.md</div><div class="indent-2">◦ getting-started.dm.md</div><div class="indent-2">▾ components/</div><div class="indent-3">◦ cards.dm.md</div><div class="indent-3">◦ callouts.dm.md</div><div class="indent">◦ docsmelogne.toml</div></div>

## Icons

Use small visual cues sparingly. The DocsMelogne Studio uses Fluent UI React icons, so application interfaces can share one consistent icon family. The generated documentation theme uses text and CSS marks and does not ship hand-drawn SVGs.

