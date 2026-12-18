import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSearchIndexes } from '../dist-engine/search.js';
import { buildSite } from '../dist-engine/builder.js';

async function testStep6() {
  console.log('Testing Step 6: generated section search index...');

  const mockDocs = [
    {
      filePath: 'docs/intro.dm.md', slug: 'docs/intro', title: 'Introduction to DocsMelogne', outHtmlPath: 'dist/docs/intro/index.html',
      order: 1, frontmatter: {}, markdown: '', raw: ''
    },
    {
      filePath: 'docs/config.dm.md', slug: 'docs/config', title: 'Configuration Guide', outHtmlPath: 'dist/docs/config/index.html',
      order: 2, frontmatter: {}, markdown: '', raw: ''
    }
  ];
  const pages = mockDocs.map((doc) => ({
    doc, title: doc.title, breadcrumb: ['Guides'], headings: [{ id: 'details', text: 'Details', level: 2 }],
    html: `<p>${doc.title} searchable content</p><h2 id="details">Details</h2><p>Configure docsmelogne.toml</p>`
  }));
  const config = { enabled: true, heading_levels: [2, 3, 4], max_text_length: 2000, index_code: true, synonyms: {}, exclude_paths: [] };
  const first = buildSearchIndexes(pages, process.cwd(), config);
  const second = buildSearchIndexes(pages, process.cwd(), config);
  assert.equal(first.files[0].json, second.files[0].json, 'Index must be deterministic');
  assert.match(first.files[0].filename, /^search-index\.[a-f0-9]{12}\.json$/);
  const index = JSON.parse(first.files[0].json);
  assert.equal(index.version, 1);
  assert.ok(index.records.some((record) => record.page === 'Introduction to DocsMelogne' && record.heading === 'Details'));
  assert.ok(index.records.some((record) => record.url === 'docs/config/'));

  const fixtureDir = path.resolve('test/fixture-step6');
  if (fs.existsSync(fixtureDir)) fs.rmSync(fixtureDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(fixtureDir, 'theme'), { recursive: true });
  fs.copyFileSync(path.resolve('theme/layout.njk'), path.join(fixtureDir, 'theme/layout.njk'));
  fs.copyFileSync(path.resolve('theme/404.njk'), path.join(fixtureDir, 'theme/404.njk'));
  fs.writeFileSync(path.join(fixtureDir, 'index.dm.md'), '---\ntitle: "Home"\n---\n# Welcome\n\nSearchable content here.\n\n## Index details\n\nA section record.');

  await buildSite({ projectDir: fixtureDir });
  const indexName = fs.readdirSync(path.join(fixtureDir, 'dist')).find((name) => /^search-index\.[a-f0-9]{12}\.json$/.test(name));
  assert.ok(indexName, 'A content-hashed search index must be emitted');
  const emitted = JSON.parse(fs.readFileSync(path.join(fixtureDir, 'dist', indexName), 'utf8'));
  assert.ok(emitted.records.some((record) => record.page === 'Home' && record.heading === 'Index details'));
  const html = fs.readFileSync(path.join(fixtureDir, 'dist/index.html'), 'utf8');
  assert.ok(html.includes(indexName), 'Generated pages must point at the hashed search index');

  fs.rmSync(fixtureDir, { recursive: true, force: true });
  console.log('Step 6 tests passed successfully!');
}

testStep6().catch((error) => { console.error(error); process.exit(1); });
