import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import chokidar from 'chokidar';
import { buildSite } from './builder.js';
import { loadConfig } from './config.js';

export interface DevServerOptions {
  projectDir: string;
  port?: number;
  open?: boolean;
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const LIVE_RELOAD_SCRIPT = `
<!-- DocsMelogne Dev Live Reload -->
<script>
(() => {
  let isReconnecting = false;
  function connect() {
    const es = new EventSource('/__dm_live_reload');
    es.onopen = () => {
      if (isReconnecting) {
        console.log('[DocsMelogne] Reconnected, reloading...');
        location.reload();
      }
    };
    es.onmessage = (e) => {
      if (e.data === 'reload') {
        console.log('[DocsMelogne] Change detected, reloading...');
        location.reload();
      }
    };
    es.onerror = () => {
      isReconnecting = true;
      es.close();
      setTimeout(connect, 1000);
    };
  }
  connect();
})();
</script>
`;

export async function startDevServer(options: DevServerOptions) {
  const projectDir = path.resolve(options.projectDir);
  const distDir = path.join(projectDir, 'dist');
  let currentPort = options.port || 3000;

  // Initial build
  console.log('[DocsMelogne] Initial build starting...');
  await buildSite({ projectDir, distDir });
  console.log('[DocsMelogne] Initial build complete.');

  // Set of active SSE response connections
  const sseClients = new Set<http.ServerResponse>();

  function notifyClients() {
    for (const client of sseClients) {
      try {
        client.write('data: reload\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
  }

  // Setup HTTP server
  const server = http.createServer((req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    // SSE endpoint for live reload
    if (pathname === '/__dm_live_reload') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive'
      });
      res.write(': connected\n\n');
      sseClients.add(res);

      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    // Resolve file path in dist/
    let relativeFilePath = pathname.replace(/^\/+/, '');
    let targetPath = path.join(distDir, relativeFilePath);

    // Check directory or missing extension
    if (fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()) {
      targetPath = path.join(targetPath, 'index.html');
    } else if (!fs.existsSync(targetPath) && fs.existsSync(`${targetPath}.html`)) {
      targetPath = `${targetPath}.html`;
    } else if (!fs.existsSync(targetPath) && fs.existsSync(path.join(targetPath, 'index.html'))) {
      targetPath = path.join(targetPath, 'index.html');
    }

    if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
      const ext = path.extname(targetPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      if (ext === '.html') {
        let htmlContent = fs.readFileSync(targetPath, 'utf-8');
        // Inject live reload script
        if (htmlContent.includes('</body>')) {
          htmlContent = htmlContent.replace('</body>', `${LIVE_RELOAD_SCRIPT}\n</body>`);
        } else {
          htmlContent += LIVE_RELOAD_SCRIPT;
        }

        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache'
        });
        res.end(htmlContent);
      } else {
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache'
        });
        fs.createReadStream(targetPath).pipe(res);
      }
    } else {
      // 404 fallback
      const notFoundPath = path.join(distDir, '404.html');
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      if (fs.existsSync(notFoundPath)) {
        let notFoundHtml = fs.readFileSync(notFoundPath, 'utf-8');
        if (notFoundHtml.includes('</body>')) {
          notFoundHtml = notFoundHtml.replace('</body>', `${LIVE_RELOAD_SCRIPT}\n</body>`);
        }
        res.end(notFoundHtml);
      } else {
        res.end('<h1>404 Not Found</h1>');
      }
    }
  });

  // Start watching files with Chokidar
  const config = loadConfig(projectDir);
  const themeDir = path.isAbsolute(config.theme)
    ? config.theme
    : path.join(projectDir, config.theme);

  const watchTargets = [
    path.join(projectDir, '**/*.dm.md'),
    path.join(projectDir, 'docsmelogne.toml'),
    themeDir
  ];

  let debounceTimer: NodeJS.Timeout | null = null;
  let isBuilding = false;
  let buildQueued = false;

  async function triggerRebuild() {
    if (isBuilding) {
      buildQueued = true;
      return;
    }
    isBuilding = true;
    try {
      console.log('[DocsMelogne] Changes detected. Rebuilding...');
      await buildSite({ projectDir, distDir });
      console.log('[DocsMelogne] Rebuild complete. Reloading browsers...');
      notifyClients();
    } catch (err) {
      console.error('[DocsMelogne] Rebuild failed:', err);
    } finally {
      isBuilding = false;
      if (buildQueued) {
        buildQueued = false;
        triggerRebuild();
      }
    }
  }

  const watcher = chokidar.watch(watchTargets, {
    ignored: [
      /(^|[/\\])\../, // ignore dotfiles
      '**/node_modules/**',
      '**/dist/**',
      '**/dist-engine/**'
    ],
    ignoreInitial: true
  });

  watcher.on('all', (event, filePath) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      triggerRebuild();
    }, 150);
  });

  // Listen on available port
  await new Promise<void>((resolve, reject) => {
    function tryListen(portToTry: number) {
      server.listen(portToTry, () => {
        currentPort = portToTry;
        console.log(`[DocsMelogne] Dev server running at http://localhost:${currentPort}/`);
        resolve();
      });

      server.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`[DocsMelogne] Port ${portToTry} in use, trying ${portToTry + 1}...`);
          tryListen(portToTry + 1);
        } else {
          reject(err);
        }
      });
    }

    tryListen(currentPort);
  });

  return {
    port: currentPort,
    server,
    watcher,
    close: async () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      await watcher.close();
      for (const client of sseClients) {
        client.end();
      }
      sseClients.clear();
      await new Promise<void>((res) => server.close(() => res()));
    }
  };
}
