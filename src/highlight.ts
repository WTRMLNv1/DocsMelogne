import { createHighlighter, type Highlighter } from 'shiki';

let globalHighlighter: Highlighter | null = null;
let highlighterPromise: Promise<Highlighter> | null = null;

const DEFAULT_LANGS = [
  'javascript',
  'typescript',
  'js',
  'ts',
  'jsx',
  'tsx',
  'json',
  'bash',
  'sh',
  'shell',
  'zsh',
  'html',
  'css',
  'toml',
  'yaml',
  'yml',
  'markdown',
  'md',
  'python',
  'py',
  'rust',
  'go',
  'sql',
  'text'
];

export async function initHighlighter(): Promise<Highlighter> {
  if (globalHighlighter) {
    return globalHighlighter;
  }
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark', 'github-light'],
      langs: DEFAULT_LANGS
    });
  }
  globalHighlighter = await highlighterPromise;
  return globalHighlighter;
}

export function getHighlighter(): Highlighter | null {
  return globalHighlighter;
}

export function highlightSync(code: string, lang: string, theme: string = 'github-dark'): string {
  if (!globalHighlighter) {
    // Fallback if not initialized yet
    return `<pre><code>${escapeHtml(code)}</code></pre>`;
  }

  const normalizedLang = (lang || 'text').trim().toLowerCase();
  const loaded = globalHighlighter.getLoadedLanguages();
  const targetLang = loaded.includes(normalizedLang) ? normalizedLang : 'text';

  try {
    return globalHighlighter.codeToHtml(code, {
      lang: targetLang,
      theme
    });
  } catch {
    return `<pre><code>${escapeHtml(code)}</code></pre>`;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
