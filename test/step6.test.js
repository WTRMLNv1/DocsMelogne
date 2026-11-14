import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import MiniSearch from 'minisearch';
import { buildSearchIndex } from '../dist-engine/search.js';
import { buildSite } from '../dist-engine/builder.js';

async function testStep6() {
  console.log('Testing Step 6: search index (MiniSearch)...');

  const mockDocs = [
    {
      filePath: 'docs/intro.dm.md',
      slug: 'docs/intro',
      title: 'Introduction to DocsMelogne',
      outHtmlPath: 'dist/docs/intro/index.html',
      order: 1,
      frontmatter: {},
      markdown: '# Introduction\nDocsMelogne is a fast, static documentation generator.',
      raw: ''
    },
    {
      filePath: 'docs/config.dm.md',
      slug: 'docs/config',
      title: 'Configuration Guide',
      outHtmlPath: 'dist/docs/config/index.html',
      order: 2,
      frontmatter: {},
      markdown: '# Configuration\nConfigure docsmelogne.toml with site name, accent, and theme.',
      raw: ''
    }
  ];

  // 1. Test buildSearchIndex and MiniSearch deserialization
  const { json } = buildSearchIndex(mockDocs);
  assert.ok(json.length > 0, 'Search index JSON should not be empty');

  const restored = MiniSearch.loadJSON(json, {
    fields: ['title', 'content'],
    storeFields: ['title', 'url']
  });

  const resultsIntro = restored.search('DocsMelogne');
  assert.ok(resultsIntro.length > 0, 'Should find results for DocsMelogne');
  assert.strictEqual(resultsIntro[0].title, 'Introduction to DocsMelogne');
  assert.strictEqual(resultsIntro[0].url, 'docs/intro/index.html');

  const resultsConfig = restored.search('toml');
  assert.ok(resultsConfig.length > 0, 'Should find results for toml');
  assert.strictEqual(resultsConfig[0].title, 'Configuration Guide');

  // 2. Test search-index.json emission during site build
  const fixtureDir = path.resolve('test/fixture-step6');
  if (fs.existsSync(fixtureDir)) {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(fixtureDir, 'theme'), { recursive: true });
  fs.copyFileSync(path.resolve('theme/layout.njk'), path.join(fixtureDir, 'theme/layout.njk'));
  fs.copyFileSync(path.resolve('theme/404.njk'), path.join(fixtureDir, 'theme/404.njk'));

  fs.writeFileSync(
    path.join(fixtureDir, 'index.dm.md'),
    '---\ntitle: "Home"\n---\n# Welcome\nSearchable content here.'
  );

  await buildSite({ projectDir: fixtureDir });

  const searchIndexPath = path.join(fixtureDir, 'dist/search-index.json');
  assert.ok(fs.existsSync(searchIndexPath), 'dist/search-index.json must be emitted');

  const emittedJson = fs.readFileSync(searchIndexPath, 'utf-8');
  const loadedIndex = MiniSearch.loadJSON(emittedJson, {
    fields: ['title', 'content'],
    storeFields: ['title', 'url']
  });

  const buildSearchResults = loadedIndex.search('Searchable');
  assert.ok(buildSearchResults.length > 0, 'Should find term in emitted search index');

  // Clean up
  fs.rmSync(fixtureDir, { recursive: true, force: true });

  console.log('Step 6 tests passed successfully!');
}

testStep6().catch((err) => {
  console.error(err);
  process.exit(1);
});
