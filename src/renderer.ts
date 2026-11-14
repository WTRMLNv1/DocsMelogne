import path from 'node:path';
import nunjucks from 'nunjucks';
import type { SiteData, PageData } from './types.js';

export function createRenderer(themeDir: string) {
  const env = nunjucks.configure(themeDir, {
    autoescape: false,
    noCache: true
  });

  return {
    renderLayout(site: SiteData, page: PageData): string {
      return env.render('layout.njk', { site, page });
    },
    render404(site: SiteData): string {
      try {
        return env.render('404.njk', { site, page: { title: '404 - Not Found' } });
      } catch {
        // Fallback to rendering layout.njk with a 404 message
        return env.render('layout.njk', {
          site,
          page: {
            title: '404 - Page Not Found',
            html: '<h1>404 - Page Not Found</h1><p>The requested page does not exist.</p><p><a href="./index.html">Back to Home</a></p>',
            toc: [],
            sourceUrl: '',
            prev: null,
            next: null
          }
        });
      }
    }
  };
}

export function relativePathBetween(fromHtmlPath: string, toTarget: string): string {
  // If toTarget is already an external URL (http://, https://, mailto:, etc.) or anchor (#), return as-is
  if (/^(?:[a-z]+:|\/\/|#)/i.test(toTarget)) {
    return toTarget;
  }

  // fromHtmlPath is e.g. "dist/guide/install/index.html" or "guide/install/index.html"
  // We want the relative path from the directory of fromHtmlPath to toTarget
  const fromDir = path.dirname(fromHtmlPath.replace(/\\/g, '/'));
  let rel = path.relative(fromDir, toTarget.replace(/\\/g, '/')).replace(/\\/g, '/');

  if (!rel.startsWith('.') && !rel.startsWith('/')) {
    rel = './' + rel;
  }
  return rel;
}
