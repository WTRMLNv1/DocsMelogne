---
title: "Getting Started"
order: 2
---

Welcome to DocsMelogne. Follow these steps to set up your documentation site.

:::steps
1. **Install DocsMelogne**
   Run the CLI directly using npx:
   ```bash
   npx docsmelogne --help
   ```

2. **Create Configuration**
   Add a `docsmelogne.toml` file to your project root:
   ```toml
   name = "My Project Docs"
   theme = "theme"
   accent = "#2563eb"
   ```

3. **Write Documentation**
   Place `*.dm.md` files next to your code or inside a `docs/` folder.
   See [[Custom Syntax]] for all supported formatting options.

4. **Build Static Site**
   Build your static site:
   ```bash
   npx docsmelogne build
   ```
:::

:::note
You can also run `npx docsmelogne dev` to launch the local development server with live reload on both docs and theme changes.
:::
