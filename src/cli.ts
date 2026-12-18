import { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './builder.js';
import { startDevServer } from './dev-server.js';

const program = new Command();

program
  .name('docsmelogne')
  .description('DocsMelogne: Static documentation generator in Node.js + TypeScript')
  .version('1.0.0');

program
  .command('init [directory]')
  .description('Create a new multi-page documentation site')
  .option('-n, --name <name>', 'Site name')
  .action(async (directory = '.', options) => {
    try {
      const projectDir = path.resolve(directory);
      const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
      const scaffoldDir = path.join(packageDir, 'templates', 'starter');
      if (!fs.existsSync(scaffoldDir)) throw new Error('Starter template is missing from the package.');
      const configExisted = fs.existsSync(path.join(projectDir, 'docsmelogne.toml'));
      copyMissingFiles(scaffoldDir, projectDir);
      copyMissingFiles(path.join(packageDir, 'theme'), path.join(projectDir, 'theme'));

      const name = options.name || path.basename(projectDir) || 'My Docs';
      const configPath = path.join(projectDir, 'docsmelogne.toml');
      if (!configExisted && fs.existsSync(configPath)) {
        const config = fs.readFileSync(configPath, 'utf-8');
        fs.writeFileSync(configPath, config.replace(/^name\s*=.*$/m, `name = ${JSON.stringify(name)}`), 'utf-8');
      }

      console.log(`[DocsMelogne] Created documentation site in ${projectDir}`);
      console.log('Next steps:');
      console.log(`  cd "${projectDir}"`);
      console.log('  npx docsmelogne dev');
      console.log('  npx docsmelogne build');
    } catch (err) {
      console.error('[DocsMelogne] Init error:', err);
      process.exitCode = 1;
    }
  });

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

function copyMissingFiles(sourceDir: string, targetDir: string) {
  if (!fs.existsSync(sourceDir)) return;
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const source = path.join(sourceDir, entry.name);
    const target = path.join(targetDir, entry.name);
    if (entry.isDirectory()) copyMissingFiles(source, target);
    else if (!fs.existsSync(target)) fs.copyFileSync(source, target);
  }
}
