import assert from 'node:assert';
import { initHighlighter } from '../dist-engine/highlight.js';
import { createMarkdownParser, parseMarkdownFile } from '../dist-engine/markdown/parser.js';

async function testStep4() {
  console.log('Testing Step 4: custom syntax (callouts, tabs, steps, wikilinks)...');
  await initHighlighter();

  const md = createMarkdownParser();

  // 1. Callouts test
  const calloutInput = `
:::note
This is a note callout.
:::

:::warning Danger Zone
Take care here!
:::

:::tip
Helpful tip.
:::
`;
  const calloutResult = parseMarkdownFile(calloutInput, md);
  assert.ok(calloutResult.html.includes('<aside class="callout note" role="note">'), 'Should contain an accessible note callout');
  assert.ok(calloutResult.html.includes('<aside class="callout warning" role="note">'), 'Should contain an accessible warning callout');
  assert.ok(calloutResult.html.includes('<aside class="callout tip" role="note">'), 'Should contain an accessible tip callout');
  assert.ok(calloutResult.html.includes('Danger Zone'), 'Should contain warning title');

  // 2. Tabs test
  const tabsInput = `
:::tabs
:::tab npm
\`\`\`bash
npm i
\`\`\`
:::
:::tab yarn
\`\`\`bash
yarn add
\`\`\`
:::
:::
`;
  const tabsResult = parseMarkdownFile(tabsInput, md);
  assert.ok(tabsResult.html.includes('<div class="tabs">'), 'Should contain tabs container');
  assert.ok(tabsResult.html.includes('data-title="npm"'), 'Should contain npm tab pane');
  assert.ok(tabsResult.html.includes('data-title="yarn"'), 'Should contain yarn tab pane');

  // 3. Steps test
  const stepsInput = `
:::steps
1. First step
2. Second step
:::
`;
  const stepsResult = parseMarkdownFile(stepsInput, md);
  assert.ok(stepsResult.html.includes('<ol class="steps">'), 'Should contain <ol class="steps">');
  assert.ok(stepsResult.html.includes('<li>First step</li>'), 'Should contain first step item');
  assert.ok(stepsResult.html.includes('<li>Second step</li>'), 'Should contain second step item');
  assert.ok(!stepsResult.html.includes('<ol class="steps">\n<ol>'), 'Should unwrap inner <ol>');

  // 4. Wikilinks resolution test
  const mockDocs = [
    {
      filePath: 'docs/guide/install.dm.md',
      slug: 'docs/guide/install',
      title: 'Installation Guide',
      outHtmlPath: 'dist/docs/guide/install/index.html',
      order: 1,
      frontmatter: {},
      markdown: '',
      raw: ''
    },
    {
      filePath: 'docs/guide/config.dm.md',
      slug: 'docs/guide/config',
      title: 'Configuration',
      outHtmlPath: 'dist/docs/guide/config/index.html',
      order: 2,
      frontmatter: {},
      markdown: '',
      raw: ''
    }
  ];

  const wikilinkInput = `
Check out the [[Installation Guide]] and [[Configuration|Custom Label]] or [[Installation Guide#section-1]].
`;
  const wikilinkResult = parseMarkdownFile(wikilinkInput, md, {
    currentDoc: mockDocs[1], // viewing from Configuration page
    allDocs: mockDocs
  });

  assert.ok(
    wikilinkResult.html.includes('<a href="../install/index.html">Installation Guide</a>'),
    'Should resolve cross-link relative URL with title'
  );
  assert.ok(
    wikilinkResult.html.includes('<a href="./index.html">Custom Label</a>'),
    'Should resolve cross-link with custom label'
  );
  assert.ok(
    wikilinkResult.html.includes('<a href="../install/index.html#section-1">Installation Guide</a>'),
    'Should resolve cross-link with anchor'
  );

  // 5. Broken wikilink test (must fail with file + line number)
  const brokenInput = `Line 1
Line 2
See [[Broken Page Name]] for more details.
`;
  let brokenErrorThrown = false;
  try {
    parseMarkdownFile(brokenInput, md, {
      currentDoc: {
        filePath: 'docs/test-doc.dm.md',
        slug: 'docs/test-doc',
        title: 'Test Doc',
        outHtmlPath: 'dist/docs/test-doc/index.html',
        order: 1,
        frontmatter: {},
        markdown: brokenInput,
        raw: brokenInput
      },
      allDocs: mockDocs
    });
  } catch (err) {
    brokenErrorThrown = true;
    assert.ok(
      err.message.includes('docs/test-doc.dm.md:3'),
      `Error should specify file and line number: ${err.message}`
    );
    assert.ok(
      err.message.includes('Broken Page Name'),
      `Error should mention the broken link: ${err.message}`
    );
  }

  assert.ok(brokenErrorThrown, 'Broken wikilink must throw an error');

  console.log('Step 4 tests passed successfully!');
}

testStep4().catch((err) => {
  console.error(err);
  process.exit(1);
});
