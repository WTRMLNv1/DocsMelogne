(() => {
  document.querySelectorAll('.tabs').forEach((group) => {
    const panes = [...group.querySelectorAll('.tab')];
    if (!panes.length) return;
    const bar = document.createElement('div');
    bar.className = 'tab-buttons';
    const content = document.createElement('div');
    content.className = 'tab-content';
    panes.forEach((pane, index) => {
      const name = pane.dataset.title || 'Option ' + (index + 1);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.classList.toggle('active', index === 0);
      button.addEventListener('click', () => {
        bar.querySelectorAll('button').forEach((item) => item.classList.remove('active'));
        button.classList.add('active');
        panes.forEach((item, paneIndex) => { item.hidden = paneIndex !== index; });
      });
      bar.appendChild(button);
      content.appendChild(pane);
      pane.hidden = index !== 0;
    });
    group.prepend(bar);
    group.appendChild(content);
  });

  document.querySelectorAll('pre').forEach((pre) => {
    const button = document.createElement('button');
    button.className = 'copy-button';
    button.type = 'button';
    button.textContent = 'Copy';
    button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(pre.innerText.replace(/^Copy\s*/, ''));
      button.textContent = 'Copied';
      window.setTimeout(() => { button.textContent = 'Copy'; }, 1300);
    });
    pre.prepend(button);
  });

  const search = document.querySelector('#doc-search');
  const results = document.querySelector('#search-results');
  if (!search || !results) return;
  let searchData;
  fetch(document.querySelector('.searchbox')?.dataset.index || 'search-index.json')
    .then((response) => response.json()).then((data) => { searchData = data; }).catch(() => {});
  const close = () => { results.classList.remove('open'); results.replaceChildren(); };
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    results.replaceChildren();
    if (!query) { close(); return; }
    const tokens = query.split(/\s+/).filter(Boolean);
    const scores = new Map();
    for (const [term, postings] of searchData?.index || []) {
      if (!tokens.some((token) => term.startsWith(token))) continue;
      for (const fieldPostings of Object.values(postings)) {
        for (const id of Object.keys(fieldPostings)) scores.set(id, (scores.get(id) || 0) + 1);
      }
    }
    const stored = searchData?.storedFields || {};
    const matches = [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => stored[id]).filter(Boolean).slice(0, 6);
    matches.forEach((page) => {
      const link = document.createElement('a');
      const indexUrl = new URL(document.querySelector('.searchbox')?.dataset.index || 'search-index.json', window.location.href);
      indexUrl.pathname = indexUrl.pathname.replace(/search-index\.json$/, '');
      link.href = new URL(page.url, indexUrl).href;
      link.innerHTML = '<strong></strong><small>Fieldnotes documentation</small>';
      link.querySelector('strong').textContent = page.title || 'Untitled';
      results.appendChild(link);
    });
    if (!matches.length) {
      const empty = document.createElement('a');
      empty.textContent = 'No matching pages yet';
      results.appendChild(empty);
    }
    results.classList.add('open');
  });
  search.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search.focus(); }
    if (event.key === 'Escape') close();
  });
  document.addEventListener('click', (event) => { if (!results.contains(event.target) && event.target !== search) close(); });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search.focus(); }
  });
})();
