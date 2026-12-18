import fs from 'node:fs';
import path from 'node:path';
import fg from 'fast-glob';
import ignore from 'ignore';
import matter from 'gray-matter';
import { extractTitleAndCleanMarkdown } from './markdown/parser.js';
import type { DocFile } from './types.js';

export interface DiscoverOptions {
  projectDir: string;
}

export function getIgnoreFilter(projectDir: string) {
  const ig = ignore();

  // Always ignore these directories
  ig.add([
    'node_modules/**',
    '.git/**',
    'dist/**',
    'dist-engine/**',
    'templates/**',
    '.cache/**',
    'coverage/**'
  ]);

  const gitignorePath = path.join(projectDir, '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    try {
      const gitignoreContent = fs.readFileSync(gitignorePath, 'utf-8');
      ig.add(gitignoreContent);
    } catch {
      // ignore read error
    }
  }

  return ig;
}

export function formatTitleFromSlug(slugPart: string): string {
  return slugPart
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export async function discoverDocFiles(projectDir: string): Promise<DocFile[]> {
  const ig = getIgnoreFilter(projectDir);

  // Find all *.dm.md files
  const rawMatches = await fg('**/*.dm.md', {
    cwd: projectDir,
    dot: false,
    followSymbolicLinks: false
  });

  // Filter with .gitignore
  const matchedFiles = rawMatches.filter((relPath) => {
    const normalized = relPath.replace(/\\/g, '/');
    return !ig.ignores(normalized);
  });

  const docFiles: DocFile[] = [];

  for (const relPath of matchedFiles) {
    const absolutePath = path.join(projectDir, relPath);
    const rawContent = fs.readFileSync(absolutePath, 'utf-8');

    const { data: frontmatter, content: rawMarkdown } = matter(rawContent);

    // Compute slug and output html path
    // Normalize path separators to forward slash
    const normalizedRel = relPath.replace(/\\/g, '/');
    // Strip .dm.md
    const withoutExt = normalizedRel.slice(0, -'.dm.md'.length);

    let slug: string;
    let outHtmlPath: string;

    const baseName = path.posix.basename(withoutExt);
    const dirName = path.posix.dirname(withoutExt);

    const isIndex = baseName.toLowerCase() === 'index' || baseName.toLowerCase() === 'readme';

    if (dirName === '.' && isIndex) {
      slug = '';
      outHtmlPath = 'dist/index.html';
    } else if (isIndex) {
      slug = dirName;
      outHtmlPath = `dist/${dirName}/index.html`;
    } else {
      slug = withoutExt;
      outHtmlPath = `dist/${withoutExt}/index.html`;
    }

    const { title: headingTitle, cleaned } = extractTitleAndCleanMarkdown(rawMarkdown);
    const fallbackTitle = formatTitleFromSlug(baseName);
    const title = (frontmatter.title as string) || headingTitle || fallbackTitle;
    const order = typeof frontmatter.sidebar_position === 'number'
      ? frontmatter.sidebar_position
      : typeof frontmatter.order === 'number' ? frontmatter.order : 999999;

    docFiles.push({
      filePath: normalizedRel,
      absolutePath,
      slug,
      outHtmlPath,
      title,
      order,
      frontmatter,
      markdown: cleaned,
      raw: rawContent
    });
  }

  // If there is no root index (slug === ''), but there is a file like docs/index,
  // or if we have at least one doc, designate the best candidate as root if needed
  const hasRootIndex = docFiles.some((f) => f.slug === '');
  if (!hasRootIndex && docFiles.length > 0) {
    // Check if there is a docs/index
    const docsIndex = docFiles.find((f) => f.slug === 'docs');
    if (docsIndex) {
      // Create a root alias copy so dist/index.html exists
      docFiles.push({
        ...docsIndex,
        slug: '',
        outHtmlPath: 'dist/index.html'
      });
    }
  }

  return docFiles;
}
