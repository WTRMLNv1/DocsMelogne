import { buildSynonyms, matchedWords, rankSearchRecords, tokenizeSearchText } from './search-engine.js';

(() => {
  document.querySelectorAll('[data-nav-toggle]').forEach((button) => {
    const row = button.closest('.nav-entry');
    const children = row?.nextElementSibling;
    const saved = localStorage.getItem('docsmelogne-nav:' + button.dataset.navKey);
    if (children?.classList.contains('nav-children') && saved !== null) {
      const expanded = saved === 'open';
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? '⌄' : '›';
      children.hidden = !expanded;
    }
    button.addEventListener('click', () => {
      const row = button.closest('.nav-entry');
      const children = row?.nextElementSibling;
      if (!children || !children.classList.contains('nav-children')) return;
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      button.textContent = expanded ? '›' : '⌄';
      children.hidden = expanded;
      localStorage.setItem('docsmelogne-nav:' + button.dataset.navKey, expanded ? 'closed' : 'open');
    });
  });

  document.querySelectorAll('.tabs, .dm-tabs').forEach((group) => {
    const panes = [...group.querySelectorAll(':scope > .tab, :scope > .dm-tab')];
    if (!panes.length) return;
    const bar = document.createElement('div');
    bar.className = 'tab-buttons';
    bar.setAttribute('role', 'tablist');
    const content = document.createElement('div');
    content.className = 'tab-content';
    panes.forEach((pane, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = pane.dataset.title || 'Option ' + (index + 1);
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(index === 0));
      button.classList.toggle('active', index === 0);
      button.addEventListener('click', () => {
        bar.querySelectorAll('button').forEach((item) => {
          item.classList.remove('active');
          item.setAttribute('aria-selected', 'false');
        });
        button.classList.add('active');
        button.setAttribute('aria-selected', 'true');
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
      const code = pre.querySelector('code')?.innerText || pre.innerText.replace(/^Copy\s*/, '');
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = 'Copied';
        window.setTimeout(() => { button.textContent = 'Copy'; }, 1300);
      } catch {
        button.textContent = 'Select code to copy';
      }
    });
    pre.prepend(button);
  });

  const input = document.querySelector('#doc-search');
  const box = document.querySelector('.searchbox[data-search-ui]');
  const results = document.querySelector('#search-results');
  if (!input || !box || !results) return;
  box.hidden = false;
  const live = box.querySelector('.search-live');
  let indexData = null;
  let indexPromise = null;
  let indexedRecords = [];
  let active = -1;
  let requestNumber = 0;
  let showMore = false;
  const normalise = (value) => value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const tokens = tokenizeSearchText;
  const prepareIndex = (data) => {
    data.records = (data.records || []).map((record) => ({
      ...record,
      _heading: new Set(tokens(record.heading || '')),
      _page: new Set(tokens(record.page || '')),
      _keywords: new Set((record.keywords || []).flatMap(tokens)),
      _text: new Set(record.terms || tokens(record.text || '')),
      _code: new Set(record.code_terms || tokens(record.code || ''))
    }));
    data._synonyms = buildSynonyms(data.synonyms);
    indexData = data;
    indexedRecords = data.records;
  };
  const setMessage = (message, open = true) => {
    results.replaceChildren();
    const row = document.createElement('div');
    row.className = 'search-empty';
    row.textContent = message;
    results.appendChild(row);
    results.classList.toggle('open', open);
    input.setAttribute('aria-expanded', String(open));
    input.removeAttribute('aria-activedescendant');
    active = -1;
    if (live) live.textContent = message;
  };
  const loadIndex = () => {
    if (indexData) return Promise.resolve(indexData);
    if (indexPromise) return indexPromise;
    setMessage('Loading search…');
    indexPromise = fetch(box.dataset.index, { credentials: 'same-origin' })
      .then((response) => { if (!response.ok) throw new Error('Could not load search index'); return response.json(); })
      .then((data) => { prepareIndex(data); return data; })
      .catch((error) => {
        indexPromise = null;
        setMessage('Search could not load. Focus the search box to retry.');
        throw error;
      });
    return indexPromise;
  };
  const highlightText = (element, text, queryTokens) => {
    const terms = [...new Set(queryTokens)].sort((a, b) => b.length - a.length);
    const regex = terms.length ? new RegExp(`(${terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'ig') : null;
    if (!regex) { element.textContent = text; return; }
    let cursor = 0;
    for (const match of text.matchAll(regex)) {
      const index = match.index ?? 0;
      element.append(document.createTextNode(text.slice(cursor, index)));
      const mark = document.createElement('mark');
      mark.textContent = match[0];
      element.append(mark);
      cursor = index + match[0].length;
    }
    element.append(document.createTextNode(text.slice(cursor)));
  };
  const snippetFor = (record, queryTokens) => {
    const text = (record.text || record.code || '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const lower = normalise(text);
    const positions = queryTokens.map((term) => lower.indexOf(term)).filter((position) => position >= 0);
    const pivot = positions.length ? Math.min(...positions) : 0;
    const start = Math.max(0, pivot - 55);
    const end = Math.min(text.length, start + 150);
    return (start ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
  };
  const closeResults = () => {
    results.classList.remove('open');
    results.replaceChildren();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };
  const renderMatches = (rawQuery, currentRequest) => {
    if (currentRequest !== requestNumber) return;
    const queryTokens = tokens(rawQuery);
    if (!queryTokens.length) { closeResults(); return; }
    const matches = rankSearchRecords(queryTokens, indexedRecords, indexData._synonyms);
    const limit = showMore ? 50 : 10;
    const shown = matches.slice(0, limit);
    results.replaceChildren();
    active = -1;
    input.removeAttribute('aria-activedescendant');
    if (!shown.length) {
      setMessage('No results. Try a shorter or different phrase.');
      return;
    }
    const groupMap = new Map();
    shown.forEach(({ record }, rank) => {
      const url = record.url.split('#')[0];
      const key = `${record.page}\u0000${url}`;
      let group = groupMap.get(key);
      if (!group) {
        group = document.createElement('div');
        group.className = 'search-group';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', [...(record.breadcrumb || []), record.page].join(' / '));
        const groupHeading = document.createElement('div');
        groupHeading.className = 'search-page-heading';
        groupHeading.textContent = [...(record.breadcrumb || []), record.page].filter(Boolean).join(' / ');
        group.appendChild(groupHeading);
        groupMap.set(key, group);
        results.appendChild(group);
      }
      const row = document.createElement('a');
      row.className = 'search-result';
      row.id = 'search-result-' + rank;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.href = new URL(record.url, new URL(box.dataset.index, window.location.href)).href;
      const title = document.createElement('strong');
      title.textContent = record.heading || record.page || 'Untitled';
      const breadcrumb = document.createElement('small');
      breadcrumb.textContent = [...(record.breadcrumb || []), record.page].filter(Boolean).join(' / ');
      const snippet = document.createElement('span');
      snippet.className = 'search-snippet';
      highlightText(snippet, snippetFor(record, queryTokens), [...queryTokens, ...matchedWords(queryTokens, record, indexData._synonyms)]);
      row.append(title, breadcrumb, snippet);
      groupMap.get(key).appendChild(row);
    });
    if (matches.length > limit) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'search-more';
      more.textContent = 'Show more results';
      more.addEventListener('click', () => { showMore = true; renderMatches(rawQuery, currentRequest); input.focus(); });
      results.appendChild(more);
    }
    results.classList.add('open');
    input.setAttribute('aria-expanded', 'true');
    if (live) live.textContent = `${shown.length} search ${shown.length === 1 ? 'result' : 'results'}`;
  };
  const search = async (query, currentRequest) => {
    if (!tokens(query).length) { closeResults(); return; }
    try { await loadIndex(); renderMatches(query, currentRequest); }
    catch { /* The visible retry message remains until the next open. */ }
  };
  const updateActive = (next) => {
    const rows = [...results.querySelectorAll('.search-result')];
    if (!rows.length) return;
    active = (next + rows.length) % rows.length;
    rows.forEach((row, index) => {
      row.setAttribute('aria-selected', String(index === active));
      if (index === active) {
        input.setAttribute('aria-activedescendant', row.id);
        row.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  input.addEventListener('focus', () => { showMore = false; loadIndex().then(() => { if (input.value.trim()) renderMatches(input.value, requestNumber); else closeResults(); }).catch(() => {}); });
  input.addEventListener('input', () => { showMore = false; const currentRequest = ++requestNumber; search(input.value, currentRequest); });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); updateActive(active + 1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); updateActive(active < 0 ? 0 : active - 1); }
    else if (event.key === 'Enter') {
      const row = results.querySelectorAll('.search-result')[active < 0 ? 0 : active];
      if (row) { event.preventDefault(); window.location.assign(row.href); }
    } else if (event.key === 'Escape') { closeResults(); input.blur(); }
  });
  document.addEventListener('click', (event) => { if (!box.contains(event.target)) closeResults(); });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      input.focus();
      input.select();
    }
    const target = document.activeElement;
    if (event.key === '/' && !target?.matches('input, textarea, select, [contenteditable="true"]')) {
      event.preventDefault();
      input.focus();
    }
  });
})();
