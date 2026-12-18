---
title: "Custom Syntax"
order: 4
icon: CodeRegular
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

## Rich components

Use nested directives when you need cards, accordions, columns, fields, frames, or trees. The blocks support ordinary Markdown inside them.

```md
:::cards
:::card icon="BookOpenRegular"
### A useful next step
Add a short description and a link.
:::
:::

:::accordion Questions
:::item Does this work offline?
The built site is static HTML with local search data.
:::
:::

:::columns
:::column icon="RocketRegular"
### One idea
Add a short explanation.
:::
:::column
### Another idea
Add a second explanation.
:::
:::
```

`:::expandable title` creates a disclosure. `:::fields` can contain `:::field "Label" type="text" value="example"` entries. `:::frame title` creates a titled frame, and `:::tree` styles a nested Markdown list as a file tree. Use `:::codegroup` with nested `:::code npm` blocks for switchable, copyable commands.

Tables use normal Markdown table syntax. See [[Components]] for an example of every component and its appearance.

:::note Build to check your links
Internal links are connected at build time. Run the site build after changing page names or moving files.
:::

