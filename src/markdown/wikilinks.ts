import type MarkdownIt from 'markdown-it';
import type { DocFile } from '../types.js';
import { relativePathBetween } from '../renderer.js';

export interface WikiLinkEnv {
  currentDoc?: DocFile;
  allDocs?: DocFile[];
}

export function wikilinksPlugin(md: MarkdownIt) {
  md.inline.ruler.before('link', 'wikilinks', (state, silent) => {
    const src = state.src;
    const pos = state.pos;

    // Check if starts with [[
    if (src.charCodeAt(pos) !== 0x5b || src.charCodeAt(pos + 1) !== 0x5b) {
      return false;
    }

    const start = pos + 2;
    const end = src.indexOf(']]', start);
    if (end === -1) {
      return false;
    }

    if (silent) return true;

    const rawContent = src.slice(start, end).trim();
    if (!rawContent) return false;

    // Parse target and optional label: [[Target|Label]] or [[Target#anchor|Label]]
    let target = rawContent;
    let label = '';

    if (rawContent.includes('|')) {
      const parts = rawContent.split('|');
      target = parts[0].trim();
      label = parts.slice(1).join('|').trim();
    }

    let targetPage = target;
    let anchor = '';

    if (target.includes('#')) {
      const hashIndex = target.indexOf('#');
      targetPage = target.slice(0, hashIndex).trim();
      anchor = target.slice(hashIndex + 1).trim();
    }

    if (!label) {
      label = targetPage || anchor;
    }

    const token = state.push('wikilink', 'a', 0);
    token.info = rawContent;
    token.meta = {
      targetPage,
      anchor,
      label,
      raw: rawContent
    };

    state.pos = end + 2;
    return true;
  });

  md.renderer.rules.wikilink = (tokens, idx, options, env: WikiLinkEnv) => {
    const token = tokens[idx];
    const { targetPage, anchor, label, raw } = token.meta;
    const currentDoc = env?.currentDoc;
    const allDocs = env?.allDocs || [];

    // Find target document
    let matchedDoc: DocFile | undefined;

    if (!targetPage && anchor && currentDoc) {
      // Intra-page link: [[#anchor]]
      return `<a href="#${escapeHtml(anchor)}">${escapeHtml(label)}</a>`;
    }

    const normalizedTarget = targetPage.toLowerCase();

    for (const doc of allDocs) {
      const docTitle = doc.title.toLowerCase();
      const docSlug = doc.slug.toLowerCase();
      const docFilePath = doc.filePath.toLowerCase();
      const docBaseName = docFilePath.replace(/\.dm\.md$/, '').split('/').pop() || '';

      if (
        docTitle === normalizedTarget ||
        docSlug === normalizedTarget ||
        docFilePath === normalizedTarget ||
        docBaseName === normalizedTarget ||
        docSlug.endsWith('/' + normalizedTarget)
      ) {
        matchedDoc = doc;
        break;
      }
    }

    if (!matchedDoc) {
      // Find line number in current doc
      let lineNum = 1;
      if (currentDoc) {
        const lines = (currentDoc.raw || currentDoc.markdown || '').split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes(`[[${raw}]]`) || lines[i].includes(raw)) {
            lineNum = i + 1;
            break;
          }
        }
      }

      const fileRef = currentDoc ? `${currentDoc.filePath}:${lineNum}` : `unknown:1`;
      throw new Error(`Broken cross-link "[[${raw}]]" in ${fileRef}`);
    }

    let href = currentDoc
      ? relativePathBetween(currentDoc.outHtmlPath, matchedDoc.outHtmlPath)
      : matchedDoc.slug || './';

    if (anchor) {
      href += `#${anchor}`;
    }

    return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
