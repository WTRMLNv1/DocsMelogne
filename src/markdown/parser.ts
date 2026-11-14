import MarkdownIt from 'markdown-it';
import matter from 'gray-matter';
import { highlightSync } from '../highlight.js';
import { tocPlugin } from './toc.js';
import type { TOCItem } from '../types.js';

export interface ParseResult {
  html: string;
  title: string;
  order: number;
  frontmatter: Record<string, any>;
  toc: TOCItem[];
  markdown: string;
}

export function extractTitleAndCleanMarkdown(markdown: string): { title: string | null; cleaned: string } {
  // Look for the first # Title heading
  const lines = markdown.split('\n');
  let title: string | null = null;
  let titleLineIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const match = line.match(/^#\s+(.+)$/);
    if (match) {
      title = match[1].trim();
      titleLineIndex = i;
      break;
    }
  }

  // If found at the very beginning of the document, we can optionally keep or remove it
  // But usually, layout.njk renders `<h1>{{ page.title }}</h1>`, so removing the first `# Title` prevents duplicate H1!
  if (title && titleLineIndex !== -1) {
    lines.splice(titleLineIndex, 1);
    return { title, cleaned: lines.join('\n') };
  }

  return { title: null, cleaned: markdown };
}

export function createMarkdownParser() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    highlight: (str, lang) => {
      return highlightSync(str, lang);
    }
  });

  md.use(tocPlugin);

  return md;
}

export function parseMarkdownFile(
  rawContent: string,
  md: MarkdownIt,
  fallbackTitle: string = 'Untitled'
): ParseResult {
  const { data: frontmatter, content: rawMarkdown } = matter(rawContent);

  const { title: headingTitle, cleaned } = extractTitleAndCleanMarkdown(rawMarkdown);

  const title = (frontmatter.title as string) || headingTitle || fallbackTitle;
  const order = typeof frontmatter.order === 'number' ? frontmatter.order : 999999;

  const env: { toc: TOCItem[] } = { toc: [] };
  const html = md.render(cleaned, env);

  return {
    html,
    title,
    order,
    frontmatter,
    toc: env.toc || [],
    markdown: cleaned
  };
}
