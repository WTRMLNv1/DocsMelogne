import type MarkdownIt from 'markdown-it';
import type { TOCItem } from '../types.js';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/<[^>]+>/g, '') // strip html tags
    .replace(/[^\w\s-]/g, '') // remove special chars
    .replace(/[\s_-]+/g, '-') // collapse whitespace and underscores to -
    .replace(/^-+|-+$/g, '') // trim leading/trailing hyphens
    || 'heading';
}

export interface TocPluginOptions {
  onHeading?: (item: TOCItem) => void;
  headings?: TOCItem[];
}

export function tocPlugin(md: MarkdownIt, options: TocPluginOptions = {}) {
  const slugCounts = new Map<string, number>();

  md.core.ruler.push('reset_toc_slugs', () => {
    slugCounts.clear();
    if (options.headings) {
      options.headings.length = 0;
    }
  });

  const originalHeadingOpen = md.renderer.rules.heading_open || function(tokens, idx, opts, _env, self) {
    return self.renderToken(tokens, idx, opts);
  };

  md.renderer.rules.heading_open = function(tokens, idx, opts, env, self) {
    const token = tokens[idx];
    const level = parseInt(token.tag.slice(1), 10);

    // Collect heading text from next inline token
    const nextToken = tokens[idx + 1];
    let headingText = '';
    if (nextToken && nextToken.type === 'inline') {
      const excludedFromSearch = /\{\s*search\s*=\s*false\s*\}\s*$/i.test(nextToken.content);
      if (excludedFromSearch) {
        nextToken.content = nextToken.content.replace(/\s*\{\s*search\s*=\s*false\s*\}\s*$/i, '');
        const lastText = [...(nextToken.children ?? [])].reverse().find((child) => child.type === 'text');
        if (lastText) lastText.content = lastText.content.replace(/\s*\{\s*search\s*=\s*false\s*\}\s*$/i, '');
        token.attrSet('data-search', 'false');
      }
      headingText = nextToken.children
        ? nextToken.children.reduce((acc, t) => acc + (t.content || ''), '')
        : nextToken.content;
    }

    const baseSlug = slugify(headingText);
    const count = slugCounts.get(baseSlug) || 0;
    slugCounts.set(baseSlug, count + 1);
    const finalSlug = count === 0 ? baseSlug : `${baseSlug}-${count}`;

    token.attrSet('id', finalSlug);

    const tocItem: TOCItem = {
      id: finalSlug,
      text: headingText.trim(),
      level
    };

    if (options.onHeading) {
      options.onHeading(tocItem);
    }
    if (options.headings) {
      options.headings.push(tocItem);
    }
    if (env && Array.isArray(env.toc)) {
      env.toc.push(tocItem);
    }

    return originalHeadingOpen(tokens, idx, opts, env, self);
  };
}
