import fs from 'node:fs';
import path from 'node:path';
import { parse as parseToml } from 'smol-toml';
import type { SiteConfig } from './types.js';

export const DEFAULT_CONFIG: SiteConfig = {
  name: 'DocsMelogne',
  logo: '',
  accent: '#3b82f6',
  theme: 'theme'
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
      theme: String(parsed.theme ?? siteSection.theme ?? DEFAULT_CONFIG.theme)
    };
  } catch (error) {
    console.warn(`[DocsMelogne] Warning: Failed to parse docsmelogne.toml, using default config:`, error);
    return { ...DEFAULT_CONFIG };
  }
}
