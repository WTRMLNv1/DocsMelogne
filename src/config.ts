import fs from 'node:fs';
import path from 'node:path';
import { parse as parseToml } from 'smol-toml';
import type { SearchConfig, SiteConfig } from './types.js';

export const DEFAULT_SEARCH_CONFIG: SearchConfig = {
  enabled: true,
  heading_levels: [2, 3, 4],
  max_text_length: 2000,
  index_code: true,
  synonyms: {},
  exclude_paths: []
};

export const DEFAULT_CONFIG: SiteConfig = {
  name: 'DocsMelogne',
  logo: '',
  accent: '#3b82f6',
  theme: 'theme',
  search: DEFAULT_SEARCH_CONFIG
};

export function loadConfig(projectDir: string): SiteConfig {
  const configPath = path.join(projectDir, 'docsmelogne.toml');
  if (!fs.existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }

  try {
    const rawContent = fs.readFileSync(configPath, 'utf-8');
    const parsed = parseToml(rawContent) as Record<string, any>;

    const siteSection = (parsed.site && typeof parsed.site === 'object') ? parsed.site : {};

    return {
      name: String(parsed.name ?? siteSection.name ?? DEFAULT_CONFIG.name),
      logo: String(parsed.logo ?? siteSection.logo ?? DEFAULT_CONFIG.logo),
      accent: String(parsed.accent ?? siteSection.accent ?? DEFAULT_CONFIG.accent),
    theme: String(parsed.theme ?? siteSection.theme ?? DEFAULT_CONFIG.theme),
    search: {
      ...DEFAULT_SEARCH_CONFIG,
      ...(parsed.search && typeof parsed.search === 'object' ? parsed.search : {}),
      heading_levels: Array.isArray(parsed.search?.heading_levels) ? parsed.search.heading_levels : DEFAULT_SEARCH_CONFIG.heading_levels,
      max_text_length: Number(parsed.search?.max_text_length ?? DEFAULT_SEARCH_CONFIG.max_text_length),
      index_code: parsed.search?.index_code !== false,
      enabled: parsed.search?.enabled !== false,
      synonyms: parsed.search?.synonyms && typeof parsed.search.synonyms === 'object' ? parsed.search.synonyms : {},
      exclude_paths: Array.isArray(parsed.search?.exclude_paths) ? parsed.search.exclude_paths : []
    }
    };
  } catch (error) {
    console.warn(`[DocsMelogne] Warning: Failed to parse docsmelogne.toml, using default config:`, error);
    return { ...DEFAULT_CONFIG, search: { ...DEFAULT_SEARCH_CONFIG } };
  }
}
