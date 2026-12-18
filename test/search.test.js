import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSearchIndexes, decodeHtmlEntities, stripHtmlAndMarkdown, tokenizeSearchText } from '../dist-engine/search.js';
import { createMarkdownParser, parseMarkdownFile } from '../dist-engine/markdown/parser.js';
import { buildSynonyms, matchedWords, rankSearchRecords, tokenizeSearchText as clientTokens } from '../theme/assets/search-engine.js';

const config = {
  enabled: true,
  heading_levels: [2, 3, 4],
  max_text_length: 2000,
  index_code: true,
  synonyms: { login: ['sign in', 'sign-in'] },
  exclude_paths: []
};

function fixtureDoc(overrides = {}) {
  return {
    filePath: 'docs/auth.dm.md', absolutePath: 'docs/auth.dm.md', slug: 'docs/auth', outHtmlPath: 'dist/docs/auth/index.html',
    title: 'Authentication', order: 1, frontmatter: {}, markdown: '', raw: '', ...overrides
  };
}

{
  const parsed = parseMarkdownFile('# Intro\n\n## Setup\n\n## Setup\n\n### Install', createMarkdownParser(), 'Fixture');
  assert.deepEqual(parsed.toc.map((item) => item.id), ['setup', 'setup-1', 'install']);
}

assert.equal(decodeHtmlEntities('A &amp; B &#x1f680;'), 'A & B 🚀');
assert.equal(stripHtmlAndMarkdown('<aside data-search-ignore>secret words</aside><p>Visible &amp; indexed</p>'), 'Visible & indexed');
assert.deepEqual(tokenizeSearchText('Run user_id with --dry-run'), ['run', 'user_id', 'with', '--dry-run']);
assert.deepEqual(clientTokens('User_ID --flag'), ['user_id', '--flag']);

const doc = fixtureDoc({ frontmatter: { search_keywords: ['sso'], search_boost: 2 } });
const parsed = parseMarkdownFile('---\ntitle: Authentication\n---\n\nIntro details.\n\n## Login methods\n\nUse this identifier:\n\n```text\nuser_id\n```', createMarkdownParser(), { fallbackTitle: 'Authentication' });
const page = { doc, html: parsed.html, title: parsed.title, headings: parsed.toc, breadcrumb: ['Guides'] };
const first = buildSearchIndexes([page], process.cwd(), config);
const second = buildSearchIndexes([page], process.cwd(), config);
assert.equal(first.files[0].json, second.files[0].json, 'index output is byte deterministic');
const index = JSON.parse(first.files[0].json);
assert.equal(index.version, 1);
assert.equal(index.records[0].url, 'docs/auth/');
assert.equal(index.records[1].url, 'docs/auth/#login-methods');
assert.deepEqual(index.records[0].keywords, ['sso']);
assert.ok(index.records[1].code_terms.includes('user_id'));

const marked = parseMarkdownFile('## Public details\n\nPublic text.\n\n## Private section {search=false}\n\nPrivate phrase.', createMarkdownParser(), 'Fixture');
const markedIndex = buildSearchIndexes([{ ...page, html: marked.html, headings: marked.toc }], process.cwd(), config);
const markedRecords = JSON.parse(markedIndex.files[0].json).records;
assert.ok(markedRecords.some((record) => record.heading === 'Public details'));
assert.ok(!markedRecords.some((record) => record.heading === 'Private section'));

const parentOnly = { ...config, heading_levels: [3] };
const nested = parseMarkdownFile('## Parent section\n\nParent text before child.\n\n### Child section\n\nChild text.', createMarkdownParser(), 'Fixture');
const nestedIndex = buildSearchIndexes([{ ...page, html: nested.html, headings: nested.toc }], process.cwd(), parentOnly);
const nestedRecords = JSON.parse(nestedIndex.files[0].json).records;
assert.ok(nestedRecords[0].text.includes('Parent text before child'), 'Unselected heading levels stay in the page introduction');
assert.ok(nestedRecords.some((record) => record.heading === 'Child section'));

const records = [
  { url: '/exact', page: 'Sign in', heading: 'Authentication', text: 'user_id in code', keywords: [], code: '', boost: 1 },
  { url: '/fuzzy', page: 'Setup', heading: '', text: 'authentcation details', keywords: [], code: '', boost: 1 },
  { url: '/base', page: 'Setup', heading: '', text: 'recovery workflow', keywords: [], code: '', boost: 1 },
  { url: '/boosted', page: 'Setup', heading: '', text: 'recovery workflow', keywords: [], code: '', boost: 3 },
  { url: '/identifier', page: 'API', heading: '', text: '', keywords: [], code: 'user_id', boost: 1 }
];
assert.equal(rankSearchRecords('auth', records).length > 0, true, 'supports prefixes');
assert.equal(rankSearchRecords('authentcation', records)[0].record.url, '/fuzzy', 'supports typo correction');
assert.ok(matchedWords('authentcation', { text: 'authentication' }).includes('authentication'), 'returns typo-corrected terms to highlight');
assert.equal(rankSearchRecords('login', records, buildSynonyms(config.synonyms))[0].record.url, '/exact', 'expands configured synonyms');
assert.ok(rankSearchRecords('user_id', records).some((match) => match.record.url === '/identifier'), 'matches code identifiers');
assert.equal(rankSearchRecords('recovery', records)[0].record.url, '/boosted', 'applies page boost');

const excluded = fixtureDoc({ filePath: 'changelog.dm.md', slug: 'changelog', frontmatter: { search: false } });
const excludedIndex = buildSearchIndexes([{ ...page, doc: excluded }], process.cwd(), config);
assert.equal(JSON.parse(excludedIndex.files[0].json).records.length, 0, 'omits excluded pages');
const pathExcludedIndex = buildSearchIndexes([page], process.cwd(), { ...config, exclude_paths: ['/docs/**'] });
assert.equal(JSON.parse(pathExcludedIndex.files[0].json).records.length, 0, 'omits configured path globs');

const versioned = fixtureDoc({ filePath: 'v2/auth.dm.md', slug: 'v2/auth', frontmatter: { version: 'v2', lang: 'en' } });
const versionedIndexes = buildSearchIndexes([page, { ...page, doc: versioned }], process.cwd(), config);
assert.equal(versionedIndexes.files.length, 2, 'uses separate indexes for versioned and unversioned pages');
assert.notEqual(versionedIndexes.fileForDoc.get(doc.filePath), versionedIndexes.fileForDoc.get(versioned.filePath));

const extraDir = path.resolve('test/fixture-search-extra');
fs.mkdirSync(extraDir, { recursive: true });
fs.writeFileSync(path.join(extraDir, 'search-extra.json'), JSON.stringify([
  { url: 'https://example.test/api', page: 'External API', text: 'External reference content' }
]));
const extraIndex = buildSearchIndexes([], extraDir, config);
assert.equal(JSON.parse(extraIndex.files[0].json).records[0].page, 'External API', 'merges author supplied extra records');
fs.rmSync(extraDir, { recursive: true, force: true });

console.log('Search extraction and ranking checks passed.');
