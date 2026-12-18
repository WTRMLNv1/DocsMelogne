import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { decodeHTML } from 'entities';
import type { DocFile, SearchConfig, SearchRecord, TOCItem } from './types.js';
import { slugify } from './markdown/toc.js';

export interface SearchPageInput {
  doc: DocFile;
  html: string;
  title: string;
  headings: TOCItem[];
  breadcrumb: string[];
}

export interface SearchIndexOutput {
  files: Array<{ filename: string; json: string; key: string }>;
  fileForDoc: Map<string, string>;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function decodeHtmlEntities(value: string): string {
  return decodeHTML(value);
}

export function tokenizeSearchText(value: string): string[] {
  return (value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/--[\p{L}\p{N}_-]+|[\p{L}\p{N}]+(?:[_-][\p{L}\p{N}]+)*/gu) ?? []);
}

function stripIgnoredBlocks(html: string): string {
  let result = html.replace(/<!--\s*search:ignore\s*-->([\s\S]*?)<!--\s*\/search:ignore\s*-->/gi, ' ');
  // Search-ignore elements are intentionally shallow; nested content can use the paired comment form above.
  result = result.replace(/<(\w+)([^>]*\bdata-search-ignore(?:\s*=\s*(?:"true"|'true'|true))?[^>]*)>[\s\S]*?<\/\1\s*>/gi, ' ');
  result = result.replace(/<[^>]+\bdata-search-ignore\b[^>]*\/?\s*>/gi, ' ');
  return result;
}

export function stripHtmlAndMarkdown(markdownOrHtml: string): string {
  const withoutIgnored = stripIgnoredBlocks(markdownOrHtml);
  return decodeHtmlEntities(withoutIgnored
    .replace(/```[^\n]*\n([\s\S]*?)```/g, ' $1 ')
    .replace(/`([^`]*)`/g, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/\[\[([^\]]+)\]\]/g, ' $1 ')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/^:::\s*[a-z][\w-]*(?:\s+)?/gim, ' ')
    .replace(/^:::\s*$/gm, ' ')
    .replace(/\b(?:icon|image|alt|variant|type|value)=["'][^"']*["']/g, ' ')
    .replace(/@embed\s+[^\n]+/g, ' ')
    .replace(/^[#*>\-+]+\s+/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim());
}

function cleanHtmlText(html: string): string {
  return decodeHtmlEntities(stripIgnoredBlocks(html)
    .replace(/<pre\b[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim());
}

function cleanCode(html: string): string {
  return decodeHtmlEntities([...html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)]
    .map((match) => match[1].replace(/<[^>]+>/g, ' '))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim());
}

function truncate(value: string, maximum: number): string {
  return maximum > 0 ? value.slice(0, maximum) : value;
}

function isPathExcluded(doc: DocFile, patterns: string[]): boolean {
  const normalized = `/${doc.slug}`.replace(/\/+$/, '/') || '/';
  return patterns.some((pattern) => {
    const glob = pattern.replace(/\\/g, '/').replace(/^\/*/, '/');
    const re = new RegExp(`^${escapeRegExp(glob).replace(/\\\*\\\*/g, '.*').replace(/\\\*/g, '[^/]*')}$`);
    return re.test(normalized) || re.test(doc.filePath);
  });
}

function parseVersionAndLang(doc: DocFile): { version?: string; lang?: string } {
  const version = doc.frontmatter.version;
  const lang = doc.frontmatter.lang;
  return {
    ...(version != null && version !== '' ? { version: String(version) } : {}),
    ...(lang != null && lang !== '' ? { lang: String(lang) } : {})
  };
}

function groupKey(version?: string, lang?: string): string {
  return `${version ?? ''}\u0000${lang ?? ''}`;
}

function collectPageRecords(page: SearchPageInput, config: SearchConfig): SearchRecord[] {
  const { doc, html, title, headings, breadcrumb } = page;
  if (doc.frontmatter.search === false || isPathExcluded(doc, config.exclude_paths)) return [];

  const maxText = Math.max(0, Number(config.max_text_length) || 2000);
  const keywords = Array.isArray(doc.frontmatter.search_keywords)
    ? doc.frontmatter.search_keywords.map(String)
    : typeof doc.frontmatter.search_keywords === 'string'
      ? doc.frontmatter.search_keywords.split(',').map((item: string) => item.trim()).filter(Boolean)
      : [];
  const boost = Math.max(0, Number(doc.frontmatter.search_boost ?? 1) || 1);
  const { version, lang } = parseVersionAndLang(doc);
  const baseUrl = doc.slug ? `${doc.slug}/` : './';
  const record = (anchor: string, heading: string, body: string, sectionCode: string): SearchRecord => ({
    id: `${baseUrl}${anchor ? `#${anchor}` : ''}`,
    url: `${baseUrl}${anchor ? `#${anchor}` : ''}`,
    page: title,
    heading,
    breadcrumb,
    text: truncate(body, maxText),
    code: config.index_code ? truncate(sectionCode, maxText) : '',
    keywords,
    terms: [...new Set(tokenizeSearchText(body))].sort(),
    code_terms: config.index_code ? [...new Set(tokenizeSearchText(sectionCode))].sort() : [],
    boost,
    ...parseVersionAndLang(doc)
  });

  const headingPattern = /<h([2-6])\b([^>]*)>([\s\S]*?)<\/h\1\s*>/gi;
  const matches = [...html.matchAll(headingPattern)];
  const selectedMatches = matches.filter((match) => config.heading_levels.includes(Number(match[1])));
  const records: SearchRecord[] = [];
  const pageHtml = html.slice(0, selectedMatches[0]?.index ?? html.length);
  records.push(record('', '', cleanHtmlText(pageHtml), cleanCode(pageHtml)));

  for (let index = 0; index < selectedMatches.length; index++) {
    const match = selectedMatches[index];
    const attr = match[2] ?? '';
    if (/\bdata-search-ignore\b|\bdata-search=["']false["']/i.test(attr)) continue;
    const start = (match.index ?? 0) + match[0].length;
    const end = selectedMatches[index + 1]?.index ?? html.length;
    const sectionHtml = html.slice(start, end);
    const id = attr.match(/\bid=["']([^"']+)["']/i)?.[1] ?? slugify(decodeHtmlEntities(match[3].replace(/<[^>]+>/g, '')));
    const heading = cleanHtmlText(match[3]).replace(/\{\s*search\s*=\s*false\s*\}$/i, '').trim();
    if (/\{\s*search\s*=\s*false\s*\}$/i.test(match[3])) continue;
    records.push(record(id, heading, cleanHtmlText(sectionHtml), cleanCode(sectionHtml)));
  }
  return records;
}

function readExtraRecords(projectDir: string, config: SearchConfig): SearchRecord[] {
  const file = path.join(projectDir, 'search-extra.json');
  if (!fs.existsSync(file)) return [];
  try {
    const entries = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(entries)) throw new Error('Expected an array of search records');
    return entries.filter((item) => item && typeof item.url === 'string' && typeof item.page === 'string' && typeof item.text === 'string')
      .map((item, index) => ({
        id: String(item.id ?? `${item.url}#extra-${index + 1}`),
        url: item.url,
        page: item.page,
        heading: String(item.heading ?? ''),
        breadcrumb: Array.isArray(item.breadcrumb) ? item.breadcrumb.map(String) : [],
        text: truncate(String(item.text), Math.max(0, Number(config.max_text_length) || 2000)),
        code: config.index_code ? String(item.code ?? '') : '',
        keywords: Array.isArray(item.keywords) ? item.keywords.map(String) : [],
        terms: [...new Set(tokenizeSearchText(String(item.text)))].sort(),
        code_terms: config.index_code ? [...new Set(tokenizeSearchText(String(item.code ?? '')))].sort() : [],
        boost: Number(item.boost ?? 1) || 1,
        ...(item.version != null ? { version: String(item.version) } : {}),
        ...(item.lang != null ? { lang: String(item.lang) } : {})
      }));
  } catch (error) {
    console.warn(`[DocsMelogne] Could not read search-extra.json: ${String(error)}`);
    return [];
  }
}

export function buildSearchIndexes(pages: SearchPageInput[], projectDir: string, config: SearchConfig): SearchIndexOutput {
  const buckets = new Map<string, { records: SearchRecord[]; version?: string; lang?: string }>();
  const fileForDoc = new Map<string, string>();
  const add = (record: SearchRecord) => {
    const key = groupKey(record.version, record.lang);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { records: [], version: record.version, lang: record.lang };
      buckets.set(key, bucket);
    }
    bucket.records.push(record);
  };

  for (const page of pages) {
    const group = parseVersionAndLang(page.doc);
    fileForDoc.set(page.doc.filePath, groupKey(group.version, group.lang));
    for (const record of collectPageRecords(page, config)) add(record);
  }
  for (const record of readExtraRecords(projectDir, config)) add(record);

  if (buckets.size === 0) buckets.set(groupKey(), { records: [] });
  const files = [...buckets.entries()].map(([key, bucket]) => {
    const records = bucket.records.sort((a, b) => {
      const aPage = a.url.split('#')[0];
      const bPage = b.url.split('#')[0];
      return aPage.localeCompare(bPage) || Number(Boolean(a.heading)) - Number(Boolean(b.heading)) || a.url.localeCompare(b.url) || a.id.localeCompare(b.id);
    });
    const json = `${JSON.stringify({ version: 1, records, synonyms: config.synonyms }, null, 0)}\n`;
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 12);
    return { key, json, filename: `search-index.${hash}.json` };
  }).sort((a, b) => a.key.localeCompare(b.key));
  return { files, fileForDoc };
}
