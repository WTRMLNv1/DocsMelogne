import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { startDevServer } from '../dist-engine/dev-server.js';

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, data }));
    }).on('error', reject);
  });
}

async function testStep3() {
  console.log('Testing Step 3: dev server with theme hot reload...');

  const fixtureDir = path.resolve('test/fixture-step3');
  if (fs.existsSync(fixtureDir)) {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(fixtureDir, 'theme'), { recursive: true });

  fs.copyFileSync(path.resolve('theme/layout.njk'), path.join(fixtureDir, 'theme/layout.njk'));
  fs.copyFileSync(path.resolve('theme/404.njk'), path.join(fixtureDir, 'theme/404.njk'));

  fs.writeFileSync(
    path.join(fixtureDir, 'index.dm.md'),
    `---\ntitle: "Dev Test Page"\n---\n# Dev Page\nInitial content.`
  );

  const serverInstance = await startDevServer({
    projectDir: fixtureDir,
    port: 3999
  });

  try {
    const port = serverInstance.port;
    const res = await fetchUrl(`http://localhost:${port}/`);

    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.data.includes('Dev Test Page'), 'Serves rendered HTML page');
    assert.ok(res.data.includes('__dm_live_reload'), 'Includes injected live reload script');

    // Test 404
    const res404 = await fetchUrl(`http://localhost:${port}/non-existent`);
    assert.strictEqual(res404.statusCode, 404);
    assert.ok(res404.data.includes('404'), 'Serves 404 page');

    console.log('Step 3 dev server tests passed!');
  } finally {
    await serverInstance.close();
    fs.rmSync(fixtureDir, { recursive: true, force: true });
  }
}

testStep3().catch((err) => {
  console.error(err);
  process.exit(1);
});
