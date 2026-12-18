import MarkdownIt from 'markdown-it';
import matter from 'gray-matter';
import { highlightSync } from '../highlight.js';
import { tocPlugin } from './toc.js';
import { calloutsPlugin } from './callouts.js';
import { containersPlugin } from './containers.js';
import { wikilinksPlugin } from './wikilinks.js';
import { embedPlugin } from './embed.js';
import { componentsPlugin } from './components.js';
import type { TOCItem, DocFile } from '../types.js';

export interface ParseResult {
  html: string;
  title: string;
  order: number;
  frontmatter: Record<string, any>;
  toc: TOCItem[];
  markdown: string;
}

export function extractTitleAndCleanMarkdown(markdown: string): { title: string | null; cleaned: string } {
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
  md.use(calloutsPlugin);
  md.use(containersPlugin);
  md.use(componentsPlugin);
  md.use(wikilinksPlugin);
  md.use(embedPlugin);

  return md;
}

export interface ParseOptions {
  currentDoc?: DocFile;
  allDocs?: DocFile[];
  projectDir?: string;
  fallbackTitle?: string;
}

export function parseMarkdownFile(
  rawContent: string,
  md: MarkdownIt,
  optionsOrFallbackTitle: ParseOptions | string = 'Untitled'
): ParseResult {
  const options: ParseOptions =
    typeof optionsOrFallbackTitle === 'string'
      ? { fallbackTitle: optionsOrFallbackTitle }
      : optionsOrFallbackTitle;

  const fallbackTitle = options.fallbackTitle || 'Untitled';
  const { data: frontmatter, content: rawMarkdown } = matter(rawContent);

  const { title: headingTitle, cleaned } = extractTitleAndCleanMarkdown(rawMarkdown);

  const title = (frontmatter.title as string) || headingTitle || fallbackTitle;
  const order = typeof frontmatter.order === 'number' ? frontmatter.order : 999999;

  const env: { toc: TOCItem[]; currentDoc?: DocFile; allDocs?: DocFile[]; projectDir?: string } = {
    toc: [],
    currentDoc: options.currentDoc,
    allDocs: options.allDocs,
    projectDir: options.projectDir
  };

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
