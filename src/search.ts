import MiniSearch from 'minisearch';
import type { DocFile, SearchDoc } from './types.js';

export function stripHtmlAndMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // remove code blocks
    .replace(/`[^`]*`/g, ' ') // remove inline code
    .replace(/<[^>]+>/g, ' ') // remove HTML tags
    .replace(/!\[.*?\]\(.*?\)/g, ' ') // remove images
    .replace(/\[\[.*?\]\]/g, ' ') // remove wikilinks syntax
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // keep link text
    .replace(/:::[\w\s]*/g, ' ') // remove container markers
    .replace(/@embed\s+[^\n]+/g, ' ') // remove embed directives
    .replace(/^[#*>\-+]+\s+/gm, ' ') // remove heading/list markers
    .replace(/\s+/g, ' ') // collapse whitespace
    .trim();
}

export function buildSearchIndex(docFiles: DocFile[]): { json: string; miniSearch: MiniSearch } {
  const miniSearch = new MiniSearch({
    fields: ['title', 'content'],
    storeFields: ['title', 'url'],
    searchOptions: {
      boost: { title: 2 },
      fuzzy: 0.2,
      prefix: true
    }
  });

  const docsToIndex: SearchDoc[] = docFiles.map((doc, idx) => {
    // Relative URL from root or slug
    const url = doc.slug ? `${doc.slug}/index.html` : 'index.html';
    const plainContent = stripHtmlAndMarkdown(doc.markdown);

    return {
      id: String(idx + 1),
      title: doc.title,
      url,
      content: plainContent
    };
  });

  miniSearch.addAll(docsToIndex);

  const json = JSON.stringify(miniSearch);
  return { json, miniSearch };
}
