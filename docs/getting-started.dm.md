---
title: "Getting Started"
order: 2
icon: RocketRegular
---

# From an empty folder to a finished guide.

DocsMelogne turns readable .dm.md source files into a polished static documentation site. Start with the project you already have and add pages as you need them.

## Create a project

Add a config file at the root of your project:

```toml
name = "Fieldnotes"
accent = "#58c5a0"
theme = "theme"
```

:::note This example is already configured
You can explore the source files in this repository and build the Fieldnotes example immediately.
:::

## Install and build

:::tabs
:::tab npm
```bash
npm install
npm run build
```
:::
:::tab CLI
```bash
npx docsmelogne build
```
:::
:::

## Preview your changes

Run the development server from the project root. It rebuilds your pages when a source file changes and refreshes the browser for you.

```bash
npm run start -- dev
```

The preview is available at `http://localhost:3000`. If that port is already taken, the server chooses the next available one.

## Add a page

Create a file ending in .dm.md in the project root or docs folder. Add a title and order in frontmatter, then write normal Markdown.

```md
---
title: "Your first page"
order: 5
---

# A clear title

Write for the person trying to get something done.
```

:::tip Keep your source close
Pages are plain text. Commit them with your code, review them in pull requests, and edit them in any text editor.
:::

## Next steps

Explore [[Components]] for examples of every building block, then browse [[Custom Syntax]] for the supported Markdown extensions.

