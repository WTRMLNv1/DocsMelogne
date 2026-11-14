import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { initHighlighter } from '../dist-engine/highlight.js';
import { createMarkdownParser, parseMarkdownFile } from '../dist-engine/markdown/parser.js';

async function testStep5() {
  console.log('Testing Step 5: @embed code from source files...');
  await initHighlighter();

  const fixtureDir = path.resolve('test/fixture-step5');
  if (fs.existsSync(fixtureDir)) {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(fixtureDir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(fixtureDir, 'docs'), { recursive: true });

  // Create a source code file with regions and line numbers
  const sourceCode = `// Top comment
function add(a: number, b: number): number {
  return a + b;
}

// #region multiply-util
function multiply(x: number, y: number): number {
  return x * y;
}
// #endregion multiply-util

export { add, multiply };
`;

  fs.writeFileSync(path.join(fixtureDir, 'src/math.ts'), sourceCode);

  const mockDoc = {
    filePath: 'docs/guide.dm.md',
    slug: 'docs/guide',
    title: 'Math Guide',
    absolutePath: path.join(fixtureDir, 'docs/guide.dm.md'),
    outHtmlPath: 'dist/docs/guide/index.html',
    order: 1,
    frontmatter: {},
    markdown: '',
    raw: ''
  };

  const md = createMarkdownParser();

  // Test 1: embed line range
  const inputLineRange = `
Here is lines 2-4:
@embed ../src/math.ts#L2-L4
`;
  const resultLineRange = parseMarkdownFile(inputLineRange, md, {
    currentDoc: mockDoc,
    projectDir: fixtureDir
  });

  assert.ok(resultLineRange.html.includes('shiki'), 'Highlighted with Shiki');
  const textLineRange = resultLineRange.html.replace(/<[^>]+>/g, '');
  assert.ok(resultLineRange.html.includes('shiki'), 'Highlighted with Shiki');
  assert.ok(textLineRange.includes('function add'), 'Includes function add');
  assert.ok(textLineRange.includes('return a + b;'), 'Includes return statement');
  assert.ok(!textLineRange.includes('function multiply'), 'Does not include multiply function');
  assert.ok(resultLineRange.html.includes('class="view-source"'), 'Includes view-source class');
  assert.ok(resultLineRange.html.includes('View source</a>'), 'Includes View source link');
  assert.ok(resultLineRange.html.includes('src/math.ts#L2'), 'Correct relative path with line anchor');

  // Test 2: embed named region
  const inputNamedRegion = `
Here is multiply:
@embed ../src/math.ts#multiply-util
`;
  const resultNamedRegion = parseMarkdownFile(inputNamedRegion, md, {
    currentDoc: mockDoc,
    projectDir: fixtureDir
  });

  const textNamedRegion = resultNamedRegion.html.replace(/<[^>]+>/g, '');
  assert.ok(textNamedRegion.includes('function multiply'), 'Includes multiply function');
  assert.ok(!textNamedRegion.includes('function add'), 'Does not include add function');
  assert.ok(resultNamedRegion.html.includes('class="view-source"'), 'Includes view-source class');

  // Test 3: error when file does not exist
  let missingFileThrew = false;
  try {
    parseMarkdownFile('@embed ../src/non-existent.ts', md, {
      currentDoc: mockDoc,
      projectDir: fixtureDir
    });
  } catch (err) {
    missingFileThrew = true;
    assert.ok(err.message.includes('file not found'), 'Throws file not found error');
  }
  assert.ok(missingFileThrew, 'Must throw error on missing file');

  // Test 4: error when region does not exist
  let missingRegionThrew = false;
  try {
    parseMarkdownFile('@embed ../src/math.ts#invalid-region', md, {
      currentDoc: mockDoc,
      projectDir: fixtureDir
    });
  } catch (err) {
    missingRegionThrew = true;
    assert.ok(err.message.includes('not found in source file'), 'Throws region not found error');
  }
  assert.ok(missingRegionThrew, 'Must throw error on missing region');

  // Clean up fixture
  fs.rmSync(fixtureDir, { recursive: true, force: true });

  console.log('Step 5 tests passed successfully!');
}

testStep5().catch((err) => {
  console.error(err);
  process.exit(1);
});
