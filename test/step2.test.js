import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { buildSite } from '../dist-engine/builder.js';

async function testStep2() {
  console.log('Testing Step 2: folder scan + nav...');

  const fixtureDir = path.resolve('test/fixture-step2');
  if (fs.existsSync(fixtureDir)) {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(fixtureDir, 'docs/guide'), { recursive: true });
  fs.mkdirSync(path.join(fixtureDir, 'theme'), { recursive: true });

  // Copy theme from root
  fs.copyFileSync(path.resolve('theme/layout.njk'), path.join(fixtureDir, 'theme/layout.njk'));
  fs.copyFileSync(path.resolve('theme/404.njk'), path.join(fixtureDir, 'theme/404.njk'));

  // Create docsmelogne.toml
  fs.writeFileSync(
    path.join(fixtureDir, 'docsmelogne.toml'),
    `name = "Test Site"\naccent = "#ff0000"\ntheme = "theme"\n`
  );

  // Create root index
  fs.writeFileSync(
    path.join(fixtureDir, 'index.dm.md'),
    `---\ntitle: "Home"\norder: 1\n---\n# Welcome\nHome content.`
  );

  // Create guide files
  fs.writeFileSync(
    path.join(fixtureDir, 'docs/guide/install.dm.md'),
    `---\ntitle: "Installation"\norder: 1\n---\n# Installation\nInstall instructions.`
  );

  fs.writeFileSync(
    path.join(fixtureDir, 'docs/guide/config.dm.md'),
    `---\ntitle: "Configuration"\norder: 2\n---\n# Configuration\nConfig instructions.`
  );

  // Run build
  const result = await buildSite({ projectDir: fixtureDir });

  assert.strictEqual(result.totalPages, 3, 'Should build 3 pages');

  // Verify dist structure
  assert.ok(fs.existsSync(path.join(fixtureDir, 'dist/index.html')), 'dist/index.html should exist');
  assert.ok(
    fs.existsSync(path.join(fixtureDir, 'dist/docs/guide/install/index.html')),
    'dist/docs/guide/install/index.html should exist'
  );
  assert.ok(
    fs.existsSync(path.join(fixtureDir, 'dist/docs/guide/config/index.html')),
    'dist/docs/guide/config/index.html should exist'
  );
  assert.ok(fs.existsSync(path.join(fixtureDir, 'dist/404.html')), 'dist/404.html should exist');
  assert.ok(fs.existsSync(path.join(fixtureDir, 'dist/sitemap.xml')), 'dist/sitemap.xml should exist');

  // Check content of install page
  const installHtml = fs.readFileSync(path.join(fixtureDir, 'dist/docs/guide/install/index.html'), 'utf-8');
  assert.ok(installHtml.includes('Installation'), 'Contains page title');
  assert.ok(installHtml.includes('Test Site'), 'Contains site name');
  // Check relative link from install to config
  assert.ok(installHtml.includes('../config/index.html'), 'Contains relative link to config sibling');
  // Check next link
  assert.ok(installHtml.includes('Configuration'), 'Contains pagination to next doc');

  // Clean up fixture
  fs.rmSync(fixtureDir, { recursive: true, force: true });

  console.log('Step 2 tests passed successfully!');
}

testStep2().catch((err) => {
  console.error(err);
  process.exit(1);
});
