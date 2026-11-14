import assert from 'node:assert';
import path from 'node:path';
import { initHighlighter } from '../dist-engine/highlight.js';
import { createMarkdownParser, parseMarkdownFile } from '../dist-engine/markdown/parser.js';
import { createRenderer } from '../dist-engine/renderer.js';

async function testStep1() {
  console.log('Testing Step 1: one file -> HTML...');
  await initHighlighter();

  const md = createMarkdownParser();

  const sample = `---
title: "Custom Title from Frontmatter"
order: 1
---

# Overridden Title

This is a paragraph with **bold** text.

## Section 1: Intro
Some intro text.

\`\`\`typescript
const greeting: string = "Hello DocsMelogne";
console.log(greeting);
\`\`\`

### Subsection 1.1
Sub content.

## Section 2: Conclusion
End of doc.
`;

  const parsed = parseMarkdownFile(sample, md, 'Fallback Title');

  assert.strictEqual(parsed.title, 'Custom Title from Frontmatter');
  assert.strictEqual(parsed.order, 1);
  assert.ok(parsed.html.includes('shiki'), 'HTML should contain Shiki highlighted code block');
  assert.ok(parsed.html.includes('Hello DocsMelogne'), 'HTML should contain code content');
  assert.ok(parsed.html.includes('id="section-1-intro"'), 'HTML should have heading ID');
  assert.strictEqual(parsed.toc.length, 3, 'TOC should have 3 items');
  assert.strictEqual(parsed.toc[0].id, 'section-1-intro');
  assert.strictEqual(parsed.toc[0].level, 2);

  // Test renderer
  const renderer = createRenderer(path.resolve('theme'));
  const htmlOutput = renderer.renderLayout(
    {
      name: 'DocsMelogne Test',
      logo: '',
      accent: '#2563eb',
      nav: []
    },
    {
      title: parsed.title,
      html: parsed.html,
      toc: parsed.toc,
      sourceUrl: 'test.dm.md',
      prev: null,
      next: null
    }
  );

  assert.ok(htmlOutput.includes('Custom Title from Frontmatter'), 'Rendered HTML contains page title');
  assert.ok(htmlOutput.includes('DocsMelogne Test'), 'Rendered HTML contains site name');
  assert.ok(htmlOutput.includes('section-1-intro'), 'Rendered HTML contains TOC link');

  console.log('Step 1 tests passed successfully!');
}

testStep1().catch((err) => {
  console.error(err);
  process.exit(1);
});
