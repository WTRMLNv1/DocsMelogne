import fs from 'node:fs';
import path from 'node:path';
import type MarkdownIt from 'markdown-it';
import type { DocFile } from '../types.js';
import { highlightSync } from '../highlight.js';
import { relativePathBetween } from '../renderer.js';

export interface EmbedEnv {
  currentDoc?: DocFile;
  projectDir?: string;
}

const EXT_TO_LANG: Record<string, string> = {
  '.ts': 'typescript',
  '.js': 'javascript',
  '.tsx': 'tsx',
  '.jsx': 'jsx',
  '.json': 'json',
  '.py': 'python',
  '.rs': 'rust',
  '.go': 'go',
  '.sh': 'bash',
  '.bash': 'bash',
  '.html': 'html',
  '.css': 'css',
  '.toml': 'toml',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.md': 'markdown'
};

export function extractRegion(fileContent: string, regionSpec: string): { code: string; startLine?: number } {
  const lines = fileContent.split('\n');

  if (!regionSpec) {
    return { code: fileContent, startLine: 1 };
  }

  // 1. Line range: #L10-L20 or #10-20 or #L15 or #15
  const lineRangeMatch = regionSpec.match(/^L?(\d+)(?:-L?(\d+))?$/i);
  if (lineRangeMatch) {
    const start = parseInt(lineRangeMatch[1], 10);
    const end = lineRangeMatch[2] ? parseInt(lineRangeMatch[2], 10) : start;

    const selectedLines = lines.slice(Math.max(0, start - 1), end);
    return {
      code: selectedLines.join('\n'),
      startLine: start
    };
  }

  // 2. Named region: #region <name> ... #endregion
  const regionName = regionSpec.replace(/^#/, '').trim().toLowerCase();
  const regionStartRegex = new RegExp(
    `(?:\\/\\/|#|\\/\\*|<!--)\\s*#?region\\s+${escapeRegex(regionName)}(?:\\s*\\*\\/|\\s*-->)?`,
    'i'
  );
  const regionEndRegex = /(?:\/\/|#|\/\*|<!--)\s*#?endregion(?:\s+[^\n*->]+)?(?:\s*\*\/|\s*-->)?/i;

  let insideRegion = false;
  const extracted: string[] = [];
  let foundStartLine = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (!insideRegion && regionStartRegex.test(line)) {
      insideRegion = true;
      foundStartLine = i + 2; // 1-based line after the region marker
      continue;
    }

    if (insideRegion) {
      if (regionEndRegex.test(line)) {
        break;
      }
      extracted.push(line);
    }
  }

  if (foundStartLine === -1) {
    throw new Error(`Named region "#${regionSpec}" not found in source file`);
  }

  return {
    code: extracted.join('\n'),
    startLine: foundStartLine
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function embedPlugin(md: MarkdownIt) {
  // Pre-rule: ensure lines starting with @embed have newline separation
  md.core.ruler.before('normalize', 'embed_separate', (state) => {
    state.src = state.src.replace(/(^|[^\n])\n(@embed\s+[^\n]+)/g, '$1\n\n$2');
  });

  md.block.ruler.before('paragraph', 'embed_code', (state, startLine, endLine, silent) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    const lineText = state.src.slice(start, max).trim();

    // Match @embed path/to/file#region or @embed path/to/file
    const match = lineText.match(/^@embed\s+([^\s#]+)(?:#([^\s]+))?$/);
    if (!match) return false;

    if (silent) return true;

    const filePath = match[1];
    const region = match[2] || '';

    const token = state.push('embed_code', '', 0);
    token.info = lineText;
    token.meta = {
      filePath,
      region,
      lineNum: startLine + 1
    };

    state.line = startLine + 1;
    return true;
  });

  md.renderer.rules.embed_code = (tokens, idx, options, env: EmbedEnv) => {
    const token = tokens[idx];
    const { filePath, region, lineNum } = token.meta;
    const currentDoc = env?.currentDoc;
    const projectDir = env?.projectDir || process.cwd();

    // Resolve file path
    let resolvedPath: string | null = null;

    if (currentDoc) {
      const fromDocDir = path.resolve(path.dirname(currentDoc.absolutePath), filePath);
      if (fs.existsSync(fromDocDir)) {
        resolvedPath = fromDocDir;
      }
    }

    if (!resolvedPath) {
      const fromProjectRoot = path.resolve(projectDir, filePath);
      if (fs.existsSync(fromProjectRoot)) {
        resolvedPath = fromProjectRoot;
      }
    }

    if (!resolvedPath || !fs.existsSync(resolvedPath)) {
      const fileRef = currentDoc ? `${currentDoc.filePath}:${lineNum}` : `unknown:${lineNum}`;
      throw new Error(`Cannot embed file "${filePath}": file not found (at ${fileRef})`);
    }

    const fileContent = fs.readFileSync(resolvedPath, 'utf-8');
    let extracted: { code: string; startLine?: number };

    try {
      extracted = extractRegion(fileContent, region);
    } catch (err: any) {
      const fileRef = currentDoc ? `${currentDoc.filePath}:${lineNum}` : `unknown:${lineNum}`;
      throw new Error(`Error embedding "${filePath}#${region}": ${err.message} (at ${fileRef})`);
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const lang = EXT_TO_LANG[ext] || 'text';
    const highlighted = highlightSync(extracted.code, lang);

    // Compute relative link for "View source"
    let sourceLink = currentDoc
      ? relativePathBetween(currentDoc.outHtmlPath, path.relative(projectDir, resolvedPath))
      : filePath;

    if (extracted.startLine) {
      sourceLink += `#L${extracted.startLine}`;
    }

    return `${highlighted}\n<a href="${escapeHtml(sourceLink)}" class="view-source">View source</a>\n`;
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
