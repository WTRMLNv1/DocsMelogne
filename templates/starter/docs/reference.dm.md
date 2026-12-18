---
title: "Reference"
order: 4
icon: BookQuestionMarkRegular
sidebar_button: true
search_keywords: [search, index, fuzzy]
---

# Navigation and search, explained.

The starter uses folder paths for sidebar groups and page frontmatter for labels, order, icons, and initial collapse state.

## Sidebar groups

Put related pages in a folder. Add index.dm.md to set the visible group label and its initial state:

```yaml
---
title: "API Reference"
sidebar_label: "API"
sidebar_collapsed: true
icon: BookQuestionMarkRegular
---
```

Children become links nested under that group. Each group has a toggle button, and the active page expands its ancestors automatically.

## Search

The build creates one search record for the page introduction and one for each configured section heading. Results link directly to section anchors and show their breadcrumb, title, and a matching snippet. Prefix, typo-tolerant, synonym, and weighted field matching all run in the browser from a static hashed index.

Add aliases with `search_keywords`, tune a page with `search_boost`, or exclude it with `search: false`. Add `{search=false}` to a heading to omit that section from results. `search-extra.json` can add entries for external pages or generated references.

:::note Keyboard shortcut
Press Ctrl K or / to focus search. Use the arrow keys to move through results, Enter to open one, and Escape to close the list.
:::

## Frontmatter options

| Key | Purpose |
|:--|:--|
| title | Page title shown above the content |
| order | Page position within its folder |
| sidebar_label | Short label shown in the navigation |
| sidebar_position | Navigation order, overriding order |
| sidebar_collapsed | Starts a folder group closed |
| sidebar_button | Style a page link as a sidebar action |
| icon | Fluent UI React icon component name |
| search | Exclude the page when set to `false` |
| search_keywords | Search aliases added to page records |
| search_boost | Ranking multiplier for page records |
| version, lang | Select a version and language index |

Search settings live in `[search]` in `docsmelogne.toml`: `enabled`, `heading_levels`, `max_text_length`, `index_code`, `exclude_paths`, and `[search.synonyms]`.

