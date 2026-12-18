---
title: "Custom Syntax"
order: 4
---

# A small format with room to grow.

A .dm.md page is Markdown with a few focused extensions. Frontmatter sets page details; standard Markdown handles the rest; HTML gives you precise control when a page needs a custom layout.

## Page metadata

Add a YAML frontmatter block at the top of the file:

```yaml
---
title: "Custom Syntax"
order: 4
---
```

The title appears in navigation and the page header. Lower order values appear earlier in the docs navigation.

## Links between pages

Use a wiki link for a page title. DocsMelogne resolves it when the site builds:

```md
Read the [[Getting Started]] guide.
```

Regular Markdown links work too. Use a relative link for a file or an absolute URL for an external destination.

## Callouts

Choose a tone that matches the message. Add an optional title after the type:

```md
:::tip A little shortcut
Link related pages with [[Custom Syntax]].
:::
```

Supported callouts are tip, note, and warning.

## Steps

Use a numbered list inside the steps container:

```md
:::steps
1. Add a .dm.md file.
2. Write the page content.
3. Run the build.
:::
```

## Tabs

Put a tab label on each nested tab block. Markdown and fenced code are supported inside each panel:

```md
:::tabs
:::tab npm
npm install docsmelogne
:::
:::tab pnpm
pnpm add docsmelogne
:::
:::
```

Tabs work well for alternatives that share the same outcome. Keep labels short and descriptive.

## Rich layouts

For image cards, tables, accordions, columns, frames, fields, and file trees, combine normal Markdown with semantic HTML. The Fieldnotes [[Components]] page has copyable examples and the theme’s component styling.

:::note Build to check your links
Internal links are connected at build time. Run the site build after changing page names or moving files.
:::

