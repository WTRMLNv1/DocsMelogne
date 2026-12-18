export interface SiteConfig {
  name: string;
  logo: string;
  accent: string;
  theme: string;
  search: SearchConfig;
}

export interface SearchConfig {
  enabled: boolean;
  heading_levels: number[];
  max_text_length: number;
  index_code: boolean;
  synonyms: Record<string, string[]>;
  exclude_paths: string[];
}

export interface NavItem {
  title: string;
  url: string;
  children: NavItem[];
  active: boolean;
  collapsible?: boolean;
  collapsed?: boolean;
  iconHtml?: string;
  button?: boolean;
}

export interface TOCItem {
  id: string;
  text: string;
  level: number;
}

export interface PagePaginationLink {
  title: string;
  url: string;
}

export interface PageData {
  title: string;
  html: string;
  toc: TOCItem[];
  sourceUrl: string;
  prev: PagePaginationLink | null;
  next: PagePaginationLink | null;
}

export interface SiteData {
  name: string;
  logo: string;
  accent: string;
  assetBaseUrl?: string;
  nav: NavItem[];
  searchIndexUrl?: string;
  searchDataUrl?: string;
}

export interface DocFile {
  filePath: string; // relative to root e.g. "docs/guide.dm.md"
  absolutePath: string;
  slug: string; // relative url slug e.g. "" for root or "guide" or "docs/guide"
  outHtmlPath: string; // e.g. "dist/index.html" or "dist/guide/index.html"
  title: string;
  order: number;
  frontmatter: Record<string, any>;
  markdown: string;
  raw: string;
}

export interface SearchDoc {
  id: string;
  title: string;
  url: string;
  content: string;
  headings?: Array<{ title: string; id: string }>;
}

export interface SearchRecord {
  id: string;
  url: string;
  page: string;
  heading: string;
  breadcrumb: string[];
  text: string;
  code: string;
  keywords: string[];
  terms?: string[];
  code_terms?: string[];
  boost: number;
  version?: string;
  lang?: string;
}
