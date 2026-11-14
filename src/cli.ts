import { Command } from 'commander';
import path from 'node:path';
import { buildSite } from './builder.js';
import { startDevServer } from './dev-server.js';

const program = new Command();

program
  .name('docsmelogne')
  .description('DocsMelogne: Static documentation generator in Node.js + TypeScript')
  .version('1.0.0');

program
  .command('build')
  .description('Build static site into ./dist')
  .option('-d, --dir <path>', 'Project directory', '.')
  .option('-o, --out <path>', 'Output directory (default: ./dist)')
  .action(async (options) => {
    try {
      const projectDir = path.resolve(options.dir);
      console.log(`[DocsMelogne] Building docs in: ${projectDir}`);
      const startTime = Date.now();
      const result = await buildSite({
        projectDir,
        distDir: options.out ? path.resolve(options.out) : undefined
      });
      const duration = Date.now() - startTime;
      console.log(`[DocsMelogne] Successfully built ${result.totalPages} pages in ${duration}ms! Output: ./dist`);
    } catch (err) {
      console.error('[DocsMelogne] Build error:', err);
      process.exit(1);
    }
  });

program
  .command('dev')
  .description('Start local development server with live reload')
  .option('-d, --dir <path>', 'Project directory', '.')
  .option('-p, --port <number>', 'Port to listen on', '3000')
  .action(async (options) => {
    try {
      const projectDir = path.resolve(options.dir);
      const port = parseInt(options.port, 10) || 3000;
      await startDevServer({ projectDir, port });
    } catch (err) {
      console.error('[DocsMelogne] Dev server error:', err);
      process.exit(1);
    }
  });

program.parse(process.argv);
