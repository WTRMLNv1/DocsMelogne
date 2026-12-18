import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';
import { discoverDocFiles } from './discovery.js';
import { buildNavTree, formatNavForPage, getLinearizedDocs, computePagination } from './nav.js';
import { initHighlighter } from './highlight.js';
import { createMarkdownParser, parseMarkdownFile } from './markdown/parser.js';
import { createRenderer, relativePathBetween } from './renderer.js';
import { buildSearchIndexes, type SearchPageInput } from './search.js';
import type { DocFile, SiteConfig, SiteData } from './types.js';

export interface BuildOptions {
  projectDir: string;
  distDir?: string;
}

export function copyDirectoryRecursive(src: string, dest: string, ignoreExts: string[] = []) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirectoryRecursive(srcPath, destPath, ignoreExts);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ignoreExts.includes(ext)) {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

export function generateSitemapXml(docFiles: DocFile[]): string {
  const urls = docFiles.map((doc) => {
    // Relative slug or normalized path
    const loc = doc.slug ? `${doc.slug}/` : '';
    return `  <url>\n    <loc>${loc}</loc>\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

function searchBreadcrumb(doc: DocFile, docs: DocFile[]): string[] {
  const segments = doc.slug.split('/').filter(Boolean);
  if (segments.length < 2) return [];
  const parts = segments.slice(0, -1);
  return parts.map((segment, index) => {
    const prefix = parts.slice(0, index + 1).join('/');
    const indexDoc = docs.find((candidate) => candidate.slug === prefix && /(?:^|\/)index\.dm\.md$/i.test(candidate.filePath));
    return String(indexDoc?.frontmatter.sidebar_label || indexDoc?.title || segment.replace(/[-_]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()));
  });
}

export async function buildSite(options: BuildOptions): Promise<{ totalPages: number }> {
  const projectDir = path.resolve(options.projectDir);
  const distDir = options.distDir ? path.resolve(options.distDir) : path.join(projectDir, 'dist');

  const config = loadConfig(projectDir);
  const themeDir = path.isAbsolute(config.theme)
    ? config.theme
    : path.join(projectDir, config.theme);

  await initHighlighter();

  // Step 1: Discover doc files
  const docFiles = await discoverDocFiles(projectDir);

  if (docFiles.length === 0) {
    console.warn('[DocsMelogne] Warning: No *.dm.md files found.');
  }

  // Clean dist directory
  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
  fs.mkdirSync(distDir, { recursive: true });

  // Step 2: Build Nav Tree & pagination
  const navTree = buildNavTree(docFiles);
  const linearDocs = getLinearizedDocs(navTree);

  const renderer = createRenderer(themeDir);
  const md = createMarkdownParser();

  // Parse pages once so their final HTML and section records share the same anchors.
  const parsedPages = new Map<DocFile, ReturnType<typeof parseMarkdownFile>>();
  for (const doc of docFiles) {
    parsedPages.set(doc, parseMarkdownFile(doc.raw, md, {
      currentDoc: doc,
      allDocs: docFiles,
      projectDir,
      fallbackTitle: doc.title
    }));
  }
  const searchPages: SearchPageInput[] = docFiles.map((doc) => {
    const parsed = parsedPages.get(doc)!;
    return {
      doc,
      html: parsed.html,
      title: parsed.title,
      headings: parsed.toc,
      breadcrumb: searchBreadcrumb(doc, docFiles)
    };
  });
  const searchIndexes = config.search.enabled
    ? buildSearchIndexes(searchPages, projectDir, config.search)
    : null;

  // Render each page
  for (const doc of docFiles) {
    const outAbsolutePath = path.join(projectDir, doc.outHtmlPath);
    const outDir = path.dirname(outAbsolutePath);
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    const navForPage = formatNavForPage(navTree, doc.outHtmlPath);
    const pagination = computePagination(linearDocs, doc);
    const parsed = parsedPages.get(doc)!;
    const key = searchIndexes?.fileForDoc.get(doc.filePath);
    const searchFile = searchIndexes?.files.find((file) => file.key === key)?.filename;

    const siteData: SiteData = {
      name: config.name,
      logo: config.logo ? relativePathBetween(doc.outHtmlPath, path.posix.join('dist', config.logo)) : '',
      accent: config.accent,
      assetBaseUrl: `${relativePathBetween(doc.outHtmlPath, 'dist/assets')}/`,
      nav: navForPage,
      searchIndexUrl: searchFile ? relativePathBetween(doc.outHtmlPath, `dist/${searchFile}`) : undefined,
      searchDataUrl: searchFile ? relativePathBetween(doc.outHtmlPath, `dist/${searchFile}`) : undefined
    };

    const pageHtml = renderer.renderLayout(siteData, {
      title: parsed.title,
      html: parsed.html,
      toc: parsed.toc,
      sourceUrl: doc.filePath,
      prev: pagination.prev,
      next: pagination.next
    });

    fs.writeFileSync(outAbsolutePath, pageHtml, 'utf-8');
  }

  // Copy theme assets (excluding .njk and sample-data.json)
  if (fs.existsSync(themeDir)) {
    copyDirectoryRecursive(themeDir, distDir, ['.njk', '.json']);
  }

  // Emit 404.html
  const rootNav = formatNavForPage(navTree, 'dist/404.html');
  const siteData404: SiteData = {
    name: config.name,
    logo: config.logo ? relativePathBetween('dist/404.html', path.posix.join('dist', config.logo)) : '',
    accent: config.accent,
    nav: rootNav
  };
  const html404 = renderer.render404(siteData404);
  fs.writeFileSync(path.join(distDir, '404.html'), html404, 'utf-8');

  // Emit sitemap.xml
  const sitemapXml = generateSitemapXml(docFiles);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');

  // Emit deterministic, content-hashed search indexes per version and language.
  for (const file of searchIndexes?.files ?? []) {
    fs.writeFileSync(path.join(distDir, file.filename), file.json, 'utf-8');
  }

  return { totalPages: docFiles.length };
}
